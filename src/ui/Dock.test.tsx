// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../config/catalog'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'
import { Dock } from './Dock'

describe('<Dock />', () => {
  beforeEach(() => {
    useConfigStore.setState({ config: DEFAULT_CONFIG, lang: 'en' })
    useUiStore.setState({ section: 'shell', exploded: false })
  })

  it('moves between the groups with the arrow keys and wraps around', () => {
    render(<Dock />)
    const shell = screen.getByRole('tab', { name: 'Shell' })
    shell.focus()
    fireEvent.keyDown(shell, { key: 'ArrowLeft' })
    const engraving = screen.getByRole('tab', { name: 'Engraving' })
    expect(engraving).toHaveFocus()
    expect(engraving).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('puts the product back together when a group is opened', () => {
    render(<Dock />)
    fireEvent.click(screen.getByRole('button', { name: 'Look inside' }))
    expect(useUiStore.getState().exploded).toBe(true)
    fireEvent.click(screen.getByRole('tab', { name: 'Cushions' }))
    expect(useUiStore.getState().exploded).toBe(false)
  })

  it('updates the total and explains it on request', () => {
    render(<Dock />)
    fireEvent.click(screen.getByRole('radio', { name: /Burgundy/ }))
    expect(screen.getByTestId('price')).toHaveTextContent('€319')
    fireEvent.click(screen.getByRole('button', { name: /Price details/ }))
    const details = document.getElementById('price-details')!
    expect(within(details).getByText('Burgundy')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(document.getElementById('price-details')).toBeNull()
  })
})
