"use client";

import type { CSSProperties } from "react";

interface LineToken {
  text: string;
  isSpace: boolean;
  delayMs: number;
}

/**
 * 将多行标题拆分为保持英文单词字距、中文单字自然换行的 Token 序列，
 * 并预计算平滑递增的描边启动延迟（避免在渲染回调里修改外部计数变量）。
 */
function buildAnimatedLines(text: string, uppercase: boolean): LineToken[][] {
  const rawLines = text.split("\n");
  const result: LineToken[][] = [];
  let tokenOrder = 0;

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const rawLine = uppercase ? rawLines[lineIdx].toUpperCase() : rawLines[lineIdx];
    const parts = rawLine.match(/[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u3400-\u9fff]+|\s+/g) ?? [];
    const tokens: LineToken[] = [];

    for (const part of parts) {
      const isSpace = /^\s+$/.test(part);
      if (isSpace) {
        tokens.push({ text: part, isSpace: true, delayMs: 0 });
      } else {
        const delayMs = 80 + lineIdx * 130 + tokenOrder * 75;
        tokens.push({ text: part, isSpace: false, delayMs });
        tokenOrder += 1;
      }
    }
    result.push(tokens);
  }

  return result;
}

/**
 * SIGMA 品牌片同款「极细线框勾勒 → 实体填充显影（Stroke-to-Fill）」标题组件：
 * - 第一阶段：用当前显示字体的极细矢量轮廓沿笔画依次描边闭合
 * - 第二阶段：线框短暂停留呼吸后，内部平滑充盈为实体，同时外描边优雅消隐
 * - 底层保留透明真实文本承担原生响应换行、字距、SEO 与复制选中，零位移跳动
 */
export default function StrokeToFillTitle({
  text,
  uppercase = true,
  className = "",
  style,
}: {
  text: string;
  uppercase?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const lines = buildAnimatedLines(text, uppercase);

  return (
    <h1 className={className} style={style}>
      {lines.map((tokens, lineIdx) => (
        <span key={lineIdx} className="block pb-[0.06em]">
          {tokens.map((tok, tokIdx) =>
            tok.isSpace ? (
              <span key={`sp-${lineIdx}-${tokIdx}`}> </span>
            ) : (
              <span key={`tk-${lineIdx}-${tokIdx}`} className="relative inline-block align-baseline">
                {/* 透明原生文本：精确决定宽度、行高、响应式折行与文本选中 */}
                <span className="select-text text-transparent">{tok.text}</span>
                {/* 同字号矢量轮廓层：先细线描边勾勒，再平滑填充为实体 */}
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                >
                  <text
                    x="0"
                    y="52%"
                    dominantBaseline="central"
                    textRendering="geometricPrecision"
                    className="sigma-stroke-fill-text"
                    style={{
                      fontFamily: "inherit",
                      fontSize: "inherit",
                      fontWeight: "inherit",
                      letterSpacing: "inherit",
                      animationDelay: `${tok.delayMs}ms`,
                    }}
                  >
                    {tok.text}
                  </text>
                </svg>
              </span>
            ),
          )}
        </span>
      ))}
    </h1>
  );
}
