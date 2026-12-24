"""
一次性脚本：为 Cloudflare R2 存储桶中已有照片与缩略图补齐
Cache-Control: public, max-age=31536000, immutable 与准确 Content-Type。
仅在原对象缺少 max-age 时执行原地 metadata 替换，支持断点重跑。
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
import mimetypes
import storage


CACHE_CONTROL = "public, max-age=31536000, immutable"


def _patch_one(key: str) -> str:
    client = storage.get_client()
    assert client is not None
    head = client.head_object(Bucket=storage.BUCKET, Key=key)
    if "max-age=31536000" in (head.get("CacheControl") or ""):
        return "skipped"
    ctype = head.get("ContentType") or mimetypes.guess_type(key)[0] or "application/octet-stream"
    client.copy_object(
        Bucket=storage.BUCKET,
        CopySource={"Bucket": storage.BUCKET, "Key": key},
        Key=key,
        MetadataDirective="REPLACE",
        ContentType=ctype,
        CacheControl=CACHE_CONTROL,
    )
    return "updated"


def main() -> None:
    client = storage.get_client()
    if not client:
        print("R2 not enabled.")
        return

    keys: list[str] = []
    paginator = client.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=storage.BUCKET):
        for obj in page.get("Contents", []):
            keys.append(obj["Key"])

    print(f"Found {len(keys)} objects in R2 bucket '{storage.BUCKET}'.")
    updated = skipped = failed = 0
    with ThreadPoolExecutor(max_workers=12) as pool:
        futs = {pool.submit(_patch_one, k): k for k in keys}
        for fut in as_completed(futs):
            try:
                res = fut.result()
                if res == "updated":
                    updated += 1
                else:
                    skipped += 1
            except Exception as e:
                failed += 1
                print(f"Failed {futs[fut]}: {e}")

    print(f"Done: updated={updated}, skipped={skipped}, failed={failed}")


if __name__ == "__main__":
    main()
