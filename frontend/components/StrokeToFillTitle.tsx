"use client";

import { useId, type CSSProperties } from "react";

interface CharItem {
  char: string;
  delayMs: number;
}

interface WordItem {
  isSpace: boolean;
  chars: CharItem[];
}

/**
 * 按「单词（防中途折行）→ 单字符（42ms 紧密重叠波浪延迟）」拆分多行标题：
 * 前一个字母刚开始勾勒时，紧邻的下一个字母立刻接续起笔，复刻适马品牌片的连锁描边流动感。
 */
function buildCascadeLines(text: string, uppercase: boolean): WordItem[][] {
  const rawLines = text.split("\n");
  const lines: WordItem[][] = [];
  let charIndex = 0;

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const rawLine = uppercase ? rawLines[lineIdx].toUpperCase() : rawLines[lineIdx];
    const parts = rawLine.match(/[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u3400-\u9fff]+|\s+/g) ?? [];
    const words: WordItem[] = [];

    for (const part of parts) {
      if (/^\s+$/.test(part)) {
        words.push({ isSpace: true, chars: [] });
        continue;
      }
      const chars: CharItem[] = [];
      for (const ch of Array.from(part)) {
        const delayMs = 120 + lineIdx * 90 + charIndex * 42;
        chars.push({ char: ch, delayMs });
        charIndex += 1;
      }
      words.push({ isSpace: false, chars });
    }
    lines.push(words);
  }

  return lines;
}

/**
 * SIGMA 品牌片同款「内裁切极细线框连锁勾勒 → 实体填充显影（Stroke-to-Fill）」标题组件：
 * - 使用字形自身 <clipPath> 裁掉向外膨胀的 50% 描边，仅保留内侧约 0.45px 高清晰锐利发丝线，
 *   在不压低透明度的前提下消除常规 SVG 描边外扩发胖感
 * - 逐字符 42ms 连锁波浪起笔，3.4s 舒缓电影节奏过渡到实心字标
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
  const uid = useId().replace(/:/g, "");
  const lines = buildCascadeLines(text, uppercase);

  return (
    <h1 className={className} style={style}>
      {lines.map((words, lineIdx) => (
        <span key={lineIdx} className="block pb-[0.06em]">
          {words.map((word, wordIdx) =>
            word.isSpace ? (
              <span key={`sp-${lineIdx}-${wordIdx}`}> </span>
            ) : (
              <span key={`wd-${lineIdx}-${wordIdx}`} className="inline-block whitespace-nowrap align-baseline">
                {word.chars.map((item, chIdx) => {
                  const clipId = `stf-${uid}-${lineIdx}-${wordIdx}-${chIdx}`;
                  const inheritedFont: CSSProperties = {
                    fontFamily: "inherit",
                    fontSize: "inherit",
                    fontWeight: "inherit",
                    letterSpacing: "inherit",
                  };
                  return (
                    <span key={`ch-${lineIdx}-${wordIdx}-${chIdx}`} className="relative inline-block align-baseline">
                      {/* 透明原生字符：保留精确字宽、行高、响应式折行与选中复制 */}
                      <span className="select-text text-transparent">{item.char}</span>
                      <svg
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                      >
                        <defs>
                          <clipPath id={clipId}>
                            <text x="0" y="52%" dominantBaseline="central" style={inheritedFont}>
                              {item.char}
                            </text>
                          </clipPath>
                        </defs>
                        {/* 内裁切发丝轮廓层：零外扩膨胀，高清晰极细白线 */}
                        <text
                          x="0"
                          y="52%"
                          dominantBaseline="central"
                          textRendering="geometricPrecision"
                          clipPath={`url(#${clipId})`}
                          className="sigma-stroke-layer"
                          style={{
                            ...inheritedFont,
                            animationDelay: `${item.delayMs}ms`,
                          }}
                        >
                          {item.char}
                        </text>
                        {/* 同坐标实心填充层：线框闭合后平滑充盈 */}
                        <text
                          x="0"
                          y="52%"
                          dominantBaseline="central"
                          textRendering="geometricPrecision"
                          className="sigma-fill-layer"
                          style={{
                            ...inheritedFont,
                            animationDelay: `${item.delayMs}ms`,
                          }}
                        >
                          {item.char}
                        </text>
                      </svg>
                    </span>
                  );
                })}
              </span>
            ),
          )}
        </span>
      ))}
    </h1>
  );
}
