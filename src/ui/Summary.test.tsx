// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../config/catalog'
import { useConfigStore } from '../store/useConfigStore'
import { Summary } from './Summary'

describe('<Summary />', () => {
  beforeEach(() => useConfigStore.setState({ config: DEFAULT_CONFIG, lang: 'en' }))

  it('shows the base price for the default build', () => {
    render(<Summary />)
    expect(screen.getByTestId('total')).toHaveTextContent('€299')
  })

  it('lists surcharges and totals them in the selected language', () => {
    useConfigStore.setState({
      config: { ...DEFAULT_CONFIG, accent: 'gold', engraving: 'Hi' },
      lang: 'de',
    })
    render(<Summary />)
    expect(screen.getByText('Gold')).toBeInTheDocument()
    expect(screen.getByText('Gravur')).toBeInTheDocument()
    expect(screen.getByTestId('total').textContent?.replace(/\u00a0/g, ' ')).toBe('364 €')
  })
})
