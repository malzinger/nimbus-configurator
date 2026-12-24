/** A price whose digits roll to the new value. Screen readers get plain text. */
export function RollingPrice({ value }: { value: string }) {
  const characters = [...value]
  return (
    <span className="rolling">
      <span className="sr-only" data-testid="price">
        {value}
      </span>
      <span className="rolling__digits" aria-hidden="true">
        {characters.map((character, index) => {
          // Counting from the right keeps each column in place when the length changes.
          const key = characters.length - index
          const digit = /\d/.test(character) ? Number(character) : null
          return digit === null ? (
            <span key={key}>{character}</span>
          ) : (
            <span key={key} className="rolling__column">
              <span className="rolling__reel" style={{ transform: `translateY(${-digit * 10}%)` }}>
                {Array.from({ length: 10 }, (_, n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
