"""AI 识图 + EXIF 智能起标题与简短描述服务（全员 admin-only）。

统一走 OpenAI Chat Completions Vision 协议，开箱支持：
  OpenAI / Google Gemini / DeepSeek / 通义千问 (Qwen) / 智谱 (GLM) / MiniMax / 自定义兼容接口。
API Key 仅存于后端 Setting 表，绝不经由公开 /api/settings 下发。
"""

import base64
import io
import ipaddress
import json
import logging
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from PIL import Image, ImageOps
from pydantic import BaseModel
from sqlalchemy.orm import Session

import storage
from auth import require_admin
from database import get_db
from models import Photo
from routes.settings import _set, get_setting

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/ai", tags=["ai"])

BACKEND_DIR = os.path.dirname(os.path.dirname(__file__))

PROVIDERS = [
    {
        "id": "openai",
        "name": "OpenAI",
        "base_url": "https://api.openai.com/v1",
        "default_model": "gpt-6-luna",
        "suggested_models": ["gpt-6-luna", "gpt-6.2-sol", "gpt-6.3-astra"],
        "supports_vision": True,
    },
    {
        "id": "gemini",
        "name": "Google Gemini",
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai",
        "default_model": "gemini-3.8-flash",
        "suggested_models": ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-4-neon", "gemini-helium"],
        "supports_vision": True,
    },
    {
        "id": "deepseek",
        "name": "DeepSeek",
        "base_url": "https://api.deepseek.com/v1",
        "default_model": "deepseek-flash",
        "suggested_models": ["deepseek-flash"],
        "supports_vision": True,
    },
    {
        "id": "qwen",
        "name": "通义千问 Qwen",
        "base_url": "https://dashscope.aliyuncs.com/compatible-mode/v1",
        "default_model": "qwen3.8-flash",
        "suggested_models": ["qwen3.8-flash", "qwen3.8-max", "qwen3-vl-plus", "qwen3-vl-flash"],
        "supports_vision": True,
    },
    {
        "id": "glm",
        "name": "智谱 GLM",
        "base_url": "https://open.bigmodel.cn/api/paas/v4",
        "default_model": "glm-4.6v-flash",
        "suggested_models": ["glm-4.6v-flash", "glm-5v-turbo", "glm-4.6v"],
        "supports_vision": True,
    },
    {
        "id": "minimax",
        "name": "MiniMax",
        "base_url": "https://api.minimax.io/v1",
        "default_model": "MiniMax-M3.1-Flash",
        "suggested_models": ["MiniMax-M3.1-Flash", "MiniMax-M4", "MiniMax-M4-Highspeed"],
        "supports_vision": True,
    },
    {
        "id": "custom",
        "name": "自定义兼容",
        "base_url": "",
        "default_model": "",
        "suggested_models": [],
        "supports_vision": True,
    },
]

PROVIDER_MAP = {p["id"]: p for p in PROVIDERS}

STYLES = [
    {
        "id": "editorial",
        "name": "极简画册",
        "instruction": "中文标题，2-8字，适马/徕卡摄影画册风格，冷静、克制、有画面感，避免浮夸鸡汤和感叹号。",
    },
    {
        "id": "poetic",
        "name": "诗意留白",
        "instruction": "中文标题，3-10字，含蓄凝练、有意境与光影氛围，不堆砌辞藻。",
    },
    {
        "id": "documentary",
        "name": "纪实直白",
        "instruction": "中文标题，3-12字，直白交代主体、地标或瞬间事件，像新闻摄影图注一样准确利落。",
    },
    {
        "id": "english",
        "name": "英文刊物",
        "instruction": "English title, 2-6 words, minimalist monograph/editorial photography tone, Title Case.",
    },
]

STYLE_MAP = {s["id"]: s for s in STYLES}


class AiConfigUpdate(BaseModel):
    provider: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    api_key: Optional[str] = None
    clear_api_key: bool = False
    title_style: Optional[str] = None
    custom_prompt: Optional[str] = None
    generate_description: Optional[bool] = None


class AiProbeRequest(BaseModel):
    provider: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    api_key: Optional[str] = None


class SuggestTitleRequest(BaseModel):
    photo_id: int
    hint: Optional[str] = None
    include_description: Optional[bool] = None
    style: Optional[str] = None
    apply: bool = False
    apply_description: bool = False


def _resolve_runtime(
    db: Session,
    provider: Optional[str] = None,
    base_url: Optional[str] = None,
    model: Optional[str] = None,
    api_key: Optional[str] = None,
) -> tuple[str, str, str, str]:
    pid = (provider or get_setting(db, "ai_provider") or "openai").strip()
    if pid not in PROVIDER_MAP:
        pid = "custom"
    preset = PROVIDER_MAP[pid]

    saved_base = get_setting(db, "ai_base_url").strip()
    saved_model = get_setting(db, "ai_model").strip()
    saved_key = get_setting(db, "ai_api_key").strip()

    eff_base = (base_url.strip() if base_url is not None else saved_base) or preset["base_url"]
    eff_model = (model.strip() if model is not None else saved_model) or preset["default_model"]
    eff_key = (api_key.strip() if api_key is not None and api_key.strip() else saved_key)
    return pid, eff_base.rstrip("/"), eff_model, eff_key


def _validate_base_url(base_url: str) -> str:
    """校验 AI API Base URL 合法性，拦截非 http(s) 协议与云元数据地址。"""
    raw = (base_url or "").strip()
    if not raw:
        return ""
    parsed = urllib.parse.urlparse(raw)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(status_code=400, detail="API Base URL 必须以 http:// 或 https:// 开头")
    host = parsed.hostname.lower()
    if host in ("169.254.169.254", "metadata.google.internal", "metadata.goog"):
        raise HTTPException(status_code=400, detail="不允许访问该地址")
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_link_local:
            raise HTTPException(status_code=400, detail="不允许访问链路本地元数据地址")
    except ValueError:
        pass
    return raw.rstrip("/")


def _is_local_base_url(base_url: str) -> bool:
    """判断是否为本机/局域网自建模型接口（如 Ollama / vLLM / LM Studio），允许免 API Key。"""
    try:
        host = (urllib.parse.urlparse(base_url).hostname or "").lower()
    except Exception:
        return False
    if host in ("localhost", "127.0.0.1", "::1", "host.docker.internal"):
        return True
    try:
        ip = ipaddress.ip_address(host)
        return ip.is_loopback or ip.is_private
    except ValueError:
        return False


def _chat_completions_url(base_url: str) -> str:
    b = base_url.rstrip("/")
    if b.endswith("/chat/completions"):
        return b
    return f"{b}/chat/completions"


def _models_url(base_url: str) -> str:
    b = base_url.rstrip("/")
    if b.endswith("/chat/completions"):
        b = b[: -len("/chat/completions")]
    if b.endswith("/models"):
        return b
    return f"{b}/models"


def _extract_error_msg(status: int, raw_text: str) -> str:
    try:
        data = json.loads(raw_text)
        if isinstance(data, dict):
            err = data.get("error")
            if isinstance(err, dict):
                return str(err.get("message") or err.get("code") or raw_text[:240])
            if isinstance(err, str):
                return err
            if data.get("message"):
                return str(data["message"])
    except Exception:
        pass
    return raw_text[:240].strip() or f"HTTP {status}"


def _http_request(
    url: str,
    method: str = "GET",
    headers: Optional[dict[str, str]] = None,
    json_body: Optional[dict] = None,
    timeout: float = 30.0,
) -> tuple[int, bytes]:
    req_headers = {"User-Agent": "HasselNotsGallery/1.0"}
    if headers:
        req_headers.update(headers)
    data = json.dumps(json_body).encode("utf-8") if json_body is not None else None
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def _read_photo_bytes(photo: Photo) -> bytes | None:
    """读取照片缩略图（优先）或原图字节，兼容 R2 与本地存储。"""
    candidates = [photo.thumbnail_path, photo.file_path]
    for path in candidates:
        if not path:
            continue
        if storage.is_remote(path):
            url = storage.public_url(path)
            if url:
                try:
                    status, body = _http_request(url, method="GET", timeout=15.0)
                    if status == 200 and body:
                        return body
                except Exception:
                    pass
            client_s3 = storage.get_client()
            if client_s3:
                bare = path[len(storage.R2_PREFIX):] if path.startswith(storage.R2_PREFIX) else path
                try:
                    obj = client_s3.get_object(Bucket=storage.BUCKET, Key=bare)
                    data = obj["Body"].read()
                    if data:
                        return data
                except Exception:
                    pass
        else:
            local_candidates = [
                path,
                os.path.join(BACKEND_DIR, path.lstrip("/")),
            ]
            for lp in local_candidates:
                if os.path.isfile(lp):
                    try:
                        with open(lp, "rb") as f:
                            data = f.read()
                        if data:
                            return data
                    except Exception:
                        pass
    return None


def _encode_vision_jpeg(raw: bytes, max_side: int = 1024) -> str:
    """将图片归一化为 ≤1024px 的 JPEG Base64 data URI，节省视觉 Token 并保证各家模型兼容。"""
    img = Image.open(io.BytesIO(raw))
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB", "L"):
        img = img.convert("RGB")
    elif img.mode == "L":
        img = img.convert("RGB")
    w, h = img.size
    if max(w, h) > max_side:
        scale = max_side / max(w, h)
        img = img.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=82, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def _build_exif_summary(photo: Photo) -> str:
    parts = []
    if photo.location_name:
        parts.append(f"拍摄地点：{photo.location_name}")
    if photo.shoot_time:
        parts.append(f"拍摄时间：{photo.shoot_time.strftime('%Y-%m-%d %H:%M')}")
    if photo.camera_model:
        cam = f"{photo.camera_make} {photo.camera_model}".strip() if photo.camera_make and not photo.camera_model.lower().startswith(photo.camera_make.lower()) else photo.camera_model
        parts.append(f"机身：{cam}")
    if photo.lens_model:
        parts.append(f"镜头：{photo.lens_model}")
    exposure = [
        photo.focal_length or "",
        photo.aperture or "",
        photo.shutter_speed or "",
        f"ISO {photo.iso}" if photo.iso else "",
    ]
    exp_str = " / ".join(x for x in exposure if x)
    if exp_str:
        parts.append(f"曝光参数：{exp_str}")
    if photo.image_width and photo.image_height:
        ratio = photo.image_width / max(1, photo.image_height)
        orient = "宽银幕横幅" if ratio >= 1.85 else ("横幅" if ratio >= 1.15 else ("方幅" if ratio >= 0.9 else "竖幅"))
        parts.append(f"画幅：{orient}（{photo.image_width}×{photo.image_height}）")
    if photo.altitude is not None:
        parts.append(f"海拔：{photo.altitude:.0f}m")
    return "\n".join(parts) if parts else "无额外 EXIF 信息"


def _clean_title(s: str) -> str:
    s = s.strip()
    s = re.sub(r"^[\d一二三四五六七八九十]+[\.、\)\s]+", "", s)
    s = re.sub(r"^[-*•]\s*", "", s)
    s = s.strip("《》「」『』\"'“”‘’ ")
    s = s.rstrip("。.")
    return s.strip()


def _parse_ai_response(content: str, include_desc: bool) -> tuple[list[str], str]:
    # 剔除推理模型可能输出的 <think>...</think>（含未闭合尾部）
    text = re.sub(r"<think>[\s\S]*?</think>", "", content or "", flags=re.IGNORECASE)
    text = re.sub(r"<think>[\s\S]*$", "", text, flags=re.IGNORECASE).strip()
    # 剔除 markdown 代码块围栏
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, flags=re.IGNORECASE)
    if fence:
        text = fence.group(1).strip()

    titles: list[str] = []
    description = ""

    # 优先解析 JSON 对象
    json_match = re.search(r"\{[\s\S]*\}", text)
    if json_match:
        try:
            obj = json.loads(json_match.group(0))
            if isinstance(obj, dict):
                raw_titles = obj.get("titles") or obj.get("title") or []
                if isinstance(raw_titles, str):
                    raw_titles = [raw_titles]
                if isinstance(raw_titles, list):
                    for t in raw_titles:
                        if isinstance(t, str):
                            ct = _clean_title(t)
                            if ct and ct not in titles:
                                titles.append(ct)
                raw_desc = obj.get("description") or obj.get("caption") or ""
                if isinstance(raw_desc, str):
                    description = raw_desc.strip().strip("\"'“”")
        except Exception:
            pass

    # JSON 轻度损坏时（如 description 里出现未转义引号或尾随逗号）用正则恢复 titles / description
    if not titles:
        arr_match = re.search(r'"titles?"\s*:\s*\[([^\]]+)\]', text, flags=re.IGNORECASE)
        if arr_match:
            for m in re.finditer(r'"([^"\\]*(?:\\.[^"\\]*)*)"', arr_match.group(1)):
                ct = _clean_title(m.group(1).replace('\\"', '"'))
                if ct and ct not in titles:
                    titles.append(ct)
        if not description and include_desc:
            desc_match = re.search(r'"(?:description|caption)"\s*:\s*"([\s\S]+?)"\s*\}?\s*$', text, flags=re.IGNORECASE)
            if desc_match:
                description = desc_match.group(1).replace('\\"', '"').strip().strip("\"'“”")

    # 兜底按行拆分
    if not titles:
        for line in text.splitlines():
            if line.strip().startswith(("{", "}", "[", "]")):
                continue
            ct = _clean_title(line)
            if ct and len(ct) <= 40 and ct not in titles:
                titles.append(ct)
            if len(titles) >= 3:
                break

    if not include_desc:
        description = ""
    return titles[:3], description


def _call_chat_completion(
    base_url: str,
    api_key: str,
    model: str,
    messages: list[dict],
    max_tokens: int = 2048,
    timeout: float = 55.0,
    allow_reasoning_only: bool = False,
) -> tuple[str, int]:
    safe_base = _validate_base_url(base_url)
    url = _chat_completions_url(safe_base)
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    def _send(token_limit: int, use_completion_key: bool, use_temperature: bool) -> tuple[int, str, int]:
        payload: dict = {
            "model": model,
            "messages": messages,
        }
        if use_temperature:
            payload["temperature"] = 0.75
        payload["max_completion_tokens" if use_completion_key else "max_tokens"] = token_limit
        t0 = time.monotonic()
        try:
            st, raw_body = _http_request(url, method="POST", headers=headers, json_body=payload, timeout=timeout)
        except TimeoutError:
            raise HTTPException(status_code=422, detail="连接模型接口超时，请稍后重试或检查网络")
        except Exception as e:
            if "timed out" in str(e).lower():
                raise HTTPException(status_code=422, detail="连接模型接口超时，请稍后重试或检查网络")
            raise HTTPException(status_code=422, detail=f"连接模型接口失败：{type(e).__name__}: {e}")
        return st, raw_body.decode("utf-8", errors="replace"), int((time.monotonic() - t0) * 1000)

    use_completion_key = False
    use_temperature = True
    token_limit = max_tokens
    status, raw_text, ms = _send(token_limit, use_completion_key, use_temperature)

    # 自动适配现代推理模型参数差异（OpenAI GPT-5/GPT-6/o 系列要求 max_completion_tokens 且禁止自定义 temperature）
    for _ in range(2):
        if status != 400:
            break
        lower = raw_text.lower()
        retried = False
        if not use_completion_key and ("max_completion_tokens" in lower or ("max_tokens" in lower and "unsupported" in lower)):
            use_completion_key = True
            retried = True
        if use_temperature and "temperature" in lower and any(k in lower for k in ("unsupported", "only the default", "not support", "must be 1", "invalid")):
            use_temperature = False
            retried = True
        if not retried:
            break
        status, raw_text, ms = _send(token_limit, use_completion_key, use_temperature)

    if status in (401, 403):
        raise HTTPException(status_code=422, detail=f"API Key 无效或无权限 ({status})：{_extract_error_msg(status, raw_text)}")
    if status == 429:
        raise HTTPException(status_code=422, detail=f"模型接口触发限流 (429)，请稍后再试：{_extract_error_msg(status, raw_text)}")
    if status >= 400:
        raise HTTPException(status_code=422, detail=f"模型接口报错 ({status})：{_extract_error_msg(status, raw_text)}")

    def _extract_choice(text: str) -> tuple[str, str, str]:
        try:
            data = json.loads(text)
        except Exception:
            raise HTTPException(status_code=422, detail="模型接口返回的不是有效 JSON")
        choices = data.get("choices") or []
        if not choices:
            raise HTTPException(status_code=422, detail="模型未返回有效内容")
        ch = choices[0] or {}
        msg = ch.get("message") or {}
        content = msg.get("content")
        if isinstance(content, list):
            content = "\n".join(
                part.get("text", "") for part in content if isinstance(part, dict) and part.get("type") == "text"
            )
        reasoning = msg.get("reasoning_content") or ""
        return (content if isinstance(content, str) else ""), (reasoning if isinstance(reasoning, str) else ""), str(ch.get("finish_reason") or "")

    content, reasoning, finish_reason = _extract_choice(raw_text)

    # 推理模型在思考阶段耗尽 max_tokens 时 content 可能为空，自动放宽一次上限重试
    if not content.strip() and finish_reason == "length" and token_limit < 4096:
        status, raw_text, ms = _send(4096, use_completion_key, use_temperature)
        if status >= 400:
            raise HTTPException(status_code=422, detail=f"模型接口报错 ({status})：{_extract_error_msg(status, raw_text)}")
        content, reasoning, finish_reason = _extract_choice(raw_text)

    if not content.strip():
        if allow_reasoning_only and reasoning.strip():
            return reasoning.strip(), ms
        raise HTTPException(status_code=422, detail="模型返回内容为空（推理思考过长被截断，请重试）")
    return content, ms


@router.get("/config")
def get_ai_config(
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    provider = get_setting(db, "ai_provider") or "openai"
    if provider not in PROVIDER_MAP:
        provider = "custom"
    return {
        "provider": provider,
        "base_url": get_setting(db, "ai_base_url"),
        "model": get_setting(db, "ai_model"),
        "api_key_configured": bool(get_setting(db, "ai_api_key").strip()),
        "title_style": get_setting(db, "ai_title_style") or "editorial",
        "custom_prompt": get_setting(db, "ai_custom_prompt"),
        "generate_description": get_setting(db, "ai_generate_description") != "false",
        "providers": PROVIDERS,
        "styles": STYLES,
    }


@router.put("/config")
def update_ai_config(
    payload: AiConfigUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    if payload.provider is not None:
        pid = payload.provider.strip()
        if pid not in PROVIDER_MAP:
            raise HTTPException(status_code=400, detail="未知模型服务商")
        _set(db, "ai_provider", pid)
    if payload.base_url is not None:
        cleaned_url = _validate_base_url(payload.base_url)
        _set(db, "ai_base_url", cleaned_url)
    if payload.model is not None:
        _set(db, "ai_model", payload.model.strip())
    if payload.clear_api_key:
        _set(db, "ai_api_key", "")
    elif payload.api_key is not None and payload.api_key.strip():
        _set(db, "ai_api_key", payload.api_key.strip())
    if payload.title_style is not None:
        sid = payload.title_style.strip()
        if sid not in STYLE_MAP:
            sid = "editorial"
        _set(db, "ai_title_style", sid)
    if payload.custom_prompt is not None:
        _set(db, "ai_custom_prompt", payload.custom_prompt.strip())
    if payload.generate_description is not None:
        _set(db, "ai_generate_description", "true" if payload.generate_description else "false")
    return get_ai_config(db=db, current_user=current_user)


@router.post("/test")
def test_ai_connection(
    payload: AiProbeRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    pid, base_url, model, api_key = _resolve_runtime(
        db, payload.provider, payload.base_url, payload.model, payload.api_key
    )
    if not base_url:
        return {"ok": False, "detail": "请先填写 API Base URL"}
    try:
        base_url = _validate_base_url(base_url)
    except HTTPException as e:
        return {"ok": False, "detail": str(e.detail)}
    if not model:
        return {"ok": False, "detail": "请先填写模型名称"}
    if not api_key and not _is_local_base_url(base_url):
        return {"ok": False, "detail": "请先填写 API Key"}
    try:
        _, ms = _call_chat_completion(
            base_url=base_url,
            api_key=api_key,
            model=model,
            messages=[{"role": "user", "content": "Reply with OK"}],
            max_tokens=512,
            timeout=25.0,
            allow_reasoning_only=True,
        )
        return {"ok": True, "latency_ms": ms, "model": model, "provider": pid, "detail": f"连接成功（{model} · {ms}ms）"}
    except HTTPException as e:
        return {"ok": False, "detail": str(e.detail)}
    except Exception as e:
        return {"ok": False, "detail": f"连接失败：{type(e).__name__}: {e}"}


@router.post("/models")
def list_provider_models(
    payload: AiProbeRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    _, base_url, _, api_key = _resolve_runtime(
        db, payload.provider, payload.base_url, payload.model, payload.api_key
    )
    if not base_url:
        raise HTTPException(status_code=400, detail="请先填写 API Base URL")
    base_url = _validate_base_url(base_url)
    if not api_key and not _is_local_base_url(base_url):
        raise HTTPException(status_code=400, detail="请先填写 API Key")
    url = _models_url(base_url)
    req_headers = {"Authorization": f"Bearer {api_key}"} if api_key else None
    try:
        status, raw_body = _http_request(
            url,
            method="GET",
            headers=req_headers,
            timeout=15.0,
        )
        raw_text = raw_body.decode("utf-8", errors="replace")
        if status >= 400:
            raise HTTPException(status_code=422, detail=f"拉取模型列表失败 ({status})：{_extract_error_msg(status, raw_text)}")
        data = json.loads(raw_text)
        raw = data.get("data") if isinstance(data, dict) else (data if isinstance(data, list) else [])
        is_google = "googleapis.com" in base_url.lower()
        ids: list[str] = []
        for item in raw or []:
            mid = item.get("id") if isinstance(item, dict) else (item if isinstance(item, str) else "")
            if is_google and mid.startswith("models/"):
                mid = mid[len("models/"):]
            if mid and mid not in ids:
                ids.append(mid)
        ids.sort()
        return {"models": ids}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"拉取模型列表失败：{type(e).__name__}")


@router.post("/suggest-title")
def suggest_photo_title(
    payload: SuggestTitleRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    photo = db.query(Photo).filter(Photo.id == payload.photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="照片不存在")

    pid, base_url, model, api_key = _resolve_runtime(db)
    if not base_url or not model or (not api_key and not _is_local_base_url(base_url)):
        raise HTTPException(status_code=400, detail="请先在后台「站点设置 → AI 标题」配置模型与 API Key")
    base_url = _validate_base_url(base_url)

    style_id = (payload.style or get_setting(db, "ai_title_style") or "editorial").strip()
    style_obj = STYLE_MAP.get(style_id, STYLES[0])
    custom_prompt = get_setting(db, "ai_custom_prompt").strip()
    include_desc = (
        payload.include_description
        if payload.include_description is not None
        else (get_setting(db, "ai_generate_description") != "false")
    )

    hint_text = (payload.hint or "").strip()[:300]
    exif_text = _build_exif_summary(photo)

    sys_prompt = (
        "你是一位专业摄影策展人，擅长为摄影作品起简洁克制的画廊标题。\n"
        f"标题风格要求：{style_obj['instruction']}\n"
        "请仔细观察照片画面内容（主体、光线、构图、色彩、季节氛围），结合拍摄地点与 EXIF 信息，"
        "给出 3 个角度各不相同的候选标题（避免照抄相机文件名或生硬拼凑参数）。\n"
    )
    if hint_text:
        sys_prompt += (
            "摄影师已提供关于本图的背景/地标/含义提示，请务必优先吸收其中的准确名称与意涵，"
            "自然融入标题与描述中，但不要生硬照搬整句提示。\n"
        )
    if include_desc:
        desc_lang = "English" if style_id == "english" else "中文"
        sys_prompt += (
            f"同时附带 1 句简短的{desc_lang}画面描述（20-45字，克制有画面感，不堆参数，不写'这张照片展示了'）。\n"
        )
    if custom_prompt:
        sys_prompt += f"额外偏好：{custom_prompt}\n"

    if include_desc:
        sys_prompt += '严格只返回 JSON，不要输出任何额外解释：{"titles": ["标题1", "标题2", "标题3"], "description": "简短描述"}'
    else:
        sys_prompt += '严格只返回 JSON，不要输出任何额外解释：{"titles": ["标题1", "标题2", "标题3"]}'

    user_parts = []
    if hint_text:
        user_parts.append(f"摄影师补充提示：{hint_text}")
    user_parts.append(f"拍摄信息（EXIF）：\n{exif_text}")
    user_parts.append(
        "请据此为这幅作品生成 3 个候选标题" + ("与 1 句简短描述。" if include_desc else "。")
    )
    user_text = "\n\n".join(user_parts)

    # 读取并编码缩略图（视觉模式）
    vision_uri: str | None = None
    raw_bytes = _read_photo_bytes(photo)
    if raw_bytes:
        try:
            vision_uri = _encode_vision_jpeg(raw_bytes)
        except Exception:
            vision_uri = None

    vision_used = bool(vision_uri)
    if vision_uri:
        messages = [
            {"role": "system", "content": sys_prompt},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": user_text},
                    {"type": "image_url", "image_url": {"url": vision_uri}},
                ],
            },
        ]
    else:
        messages = [
            {"role": "system", "content": sys_prompt},
            {"role": "user", "content": user_text},
        ]

    try:
        raw_out, ms = _call_chat_completion(base_url, api_key, model, messages, max_tokens=2048, timeout=55.0)
    except HTTPException as e:
        # 仅当上游明确报错不支持图片/多模态内容时，才自动降级为 EXIF 纯文本重试
        detail_low = str(e.detail).lower()
        if vision_uri and any(
            k in detail_low
            for k in ("image_url", "image", "vision", "multimodal", "media", "base64", "expected a string", "content_type")
        ):
            vision_used = False
            fallback_msgs = [
                {"role": "system", "content": sys_prompt},
                {"role": "user", "content": user_text},
            ]
            raw_out, ms = _call_chat_completion(base_url, api_key, model, fallback_msgs, max_tokens=2048, timeout=50.0)
        else:
            raise

    titles, description = _parse_ai_response(raw_out, include_desc)
    if not titles:
        logger.warning("AI suggest-title unparseable output (attempt 1): %r", raw_out[:300])
        # 偶发格式异常时自动重试一次
        retry_msgs = messages if vision_used else [
            {"role": "system", "content": sys_prompt},
            {"role": "user", "content": user_text},
        ]
        raw_out2, ms2 = _call_chat_completion(base_url, api_key, model, retry_msgs, max_tokens=2048, timeout=55.0)
        ms = ms2
        titles, description = _parse_ai_response(raw_out2, include_desc)
        if not titles:
            logger.warning("AI suggest-title unparseable output (attempt 2): %r", raw_out2[:300])
            raise HTTPException(status_code=422, detail="未能从模型输出中解析出候选标题")

    applied = False
    if payload.apply:
        photo.title = titles[0]
        if payload.apply_description and description:
            photo.description = description
        db.commit()
        applied = True

    return {
        "photo_id": photo.id,
        "titles": titles,
        "description": description,
        "vision_used": vision_used,
        "model": model,
        "provider": pid,
        "latency_ms": ms,
        "applied": applied,
    }
