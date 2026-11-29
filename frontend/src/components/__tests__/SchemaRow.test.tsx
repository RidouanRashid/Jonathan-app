import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SchemaRow } from '../SchemaRow'

describe('SchemaRow', () => {
  it('toont de Rust-kolom bij rol "regel"', () => {
    render(<SchemaRow role="regel" oefening="300m" volume="4x" doel="42-43s" rust="5:00" />)
    expect(screen.getByText('5:00')).toBeInTheDocument()
  })

  it('vervangt de Rust-kolom door Resultaat bij rol "resultaat"', () => {
    render(<SchemaRow role="resultaat" oefening="300m" volume="4x" doel="42-43s" resultaat="43,1s" />)
    expect(screen.getByText('43,1s')).toBeInTheDocument()
    expect(screen.queryByText('5:00')).not.toBeInTheDocument()
  })
})
