import React from 'react'

/**
 * Coach / hint bubble text: `**name**` stands out (what to look for: a chapter, a button, a block),
 * and line breaks are kept, so a bubble can be a short list.
 */
export default function BubbleText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/)
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i} className="font-heading font-bold text-cyan-200">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  )
}
