import { Fragment } from "react";
import { parseMarkdown, type InlineToken } from "@/lib/markdown";

function renderInline(tokens: InlineToken[], keyPrefix: string) {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case "text":
        return <Fragment key={key}>{token.value}</Fragment>;
      case "code":
        return (
          <code key={key} className="rounded bg-section px-1.5 py-0.5 font-mono text-[0.9em] text-navy">
            {token.value}
          </code>
        );
      case "bold":
        return (
          <strong key={key} className="font-semibold text-navy">
            {renderInline(token.children, key)}
          </strong>
        );
      case "italic":
        return <em key={key}>{renderInline(token.children, key)}</em>;
      case "link": {
        const external = /^https?:\/\//.test(token.href);
        return (
          <a
            key={key}
            href={token.href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="font-medium text-blue underline underline-offset-4 hover:text-navy"
          >
            {renderInline(token.children, key)}
          </a>
        );
      }
    }
  });
}

/** Merender Markdown artikel secara aman sebagai React JSX (tanpa dangerouslySetInnerHTML). */
export function MarkdownView({
  content,
  className = "space-y-5 text-base leading-relaxed text-text",
}: {
  content: string;
  className?: string;
}) {
  const blocks = parseMarkdown(content);

  return (
    <div className={className}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "hr":
            return <hr key={i} className="border-border" />;
          case "heading":
            if (block.level === 2) {
              return (
                <h2
                  key={i}
                  id={block.id}
                  className="scroll-mt-24 pt-4 font-heading text-2xl font-bold tracking-tight text-navy"
                >
                  {block.text}
                </h2>
              );
            }
            if (block.level === 3) {
              return (
                <h3
                  key={i}
                  id={block.id}
                  className="scroll-mt-24 pt-2 font-heading text-xl font-bold text-navy"
                >
                  {block.text}
                </h3>
              );
            }
            return (
              <h4 key={i} id={block.id} className="scroll-mt-24 pt-1 font-heading text-lg font-semibold text-navy">
                {block.text}
              </h4>
            );
          case "paragraph":
            return <p key={i}>{renderInline(block.tokens, `p-${i}`)}</p>;
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6 marker:text-blue">
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item, `ul-${i}-${j}`)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-navy">
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item, `ol-${i}-${j}`)}</li>
                ))}
              </ol>
            );
          case "blockquote":
            return (
              <blockquote
                key={i}
                className="space-y-2 rounded-r-xl border-l-4 border-blue bg-tint-blue-soft px-5 py-4 text-sm leading-relaxed text-navy"
              >
                {block.lines.map((line, j) => (
                  <p key={j}>{renderInline(line, `bq-${i}-${j}`)}</p>
                ))}
              </blockquote>
            );
        }
      })}
    </div>
  );
}
