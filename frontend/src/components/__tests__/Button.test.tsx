import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from '../Button'

describe('Button', () => {
  it('toont de labeltekst', () => {
    render(<Button>Opslaan</Button>)
    expect(screen.getByRole('button', { name: 'Opslaan' })).toBeInTheDocument()
  })

  it('gebruikt de accent-achtergrond voor de primary-variant', () => {
    render(<Button variant="primary">Doorgaan</Button>)
    expect(screen.getByRole('button')).toHaveClass('bg-accent')
  })

  it('gebruikt de ink-achtergrond voor de dark-variant', () => {
    render(<Button variant="dark">Doorgaan</Button>)
    expect(screen.getByRole('button')).toHaveClass('bg-ink')
  })
})
