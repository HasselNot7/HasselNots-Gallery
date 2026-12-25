"use client";

import type { CSSProperties } from "react";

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
 * SIGMA 品牌片同款「极细发丝线框连锁勾勒 → 实体填充显影（Stroke-to-Fill）」标题组件：
 * - 极细 0.0105em（~0.55px）矢量描边，接近工程制图发丝线质感
 * - 逐字符 42ms 紧密重叠交错起笔，前字刚起笔、后字即跟进，呈波浪式连续绘制
 * - 整体 3.4s 舒缓电影节奏：缓慢勾勒轮廓 → 线框短暂停留呼吸 → 平滑充盈实体并消隐描边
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
                {word.chars.map((item, chIdx) => (
                  <span key={`ch-${lineIdx}-${wordIdx}-${chIdx}`} className="relative inline-block align-baseline">
                    {/* 透明原生字符：保留精确字宽、行高、响应式折行与选中复制 */}
                    <span className="select-text text-transparent">{item.char}</span>
                    {/* 单字符发丝级矢量描边 → 实心显影 */}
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
                          animationDelay: `${item.delayMs}ms`,
                        }}
                      >
                        {item.char}
                      </text>
                    </svg>
                  </span>
                ))}
              </span>
            ),
          )}
        </span>
      ))}
    </h1>
  );
}
