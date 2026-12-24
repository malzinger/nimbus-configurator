// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SHELL_COLORS } from '../config/catalog'
import { useConfigStore } from '../store/useConfigStore'
import { OptionRow } from './OptionRow'

describe('<OptionRow />', () => {
  beforeEach(() => useConfigStore.setState({ lang: 'en' }))

  it('is a labelled radio group with the current value checked', () => {
    render(
      <OptionRow
        id="shell"
        title="Shell"
        options={SHELL_COLORS}
        value="sage"
        onChange={() => {}}
        sampleKey={(option) => option.id}
        fallback={(option) => option.hex}
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Shell' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /sage/i })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /burgundy, \+€20/i })).toBeInTheDocument()
  })

  it('selects with a click and moves the selection with arrow keys', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <OptionRow
        id="shell"
        title="Shell"
        options={SHELL_COLORS}
        value="graphite"
        onChange={onChange}
        sampleKey={(option) => option.id}
        fallback={(option) => option.hex}
      />,
    )

    await user.click(screen.getByRole('radio', { name: /silver/i }))
    expect(onChange).toHaveBeenLastCalledWith('silver')

    screen.getByRole('radio', { name: /graphite/i }).focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith('silver')
    expect(screen.getByRole('radio', { name: /silver/i })).toHaveFocus()

    await user.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith('graphite')
  })
})
