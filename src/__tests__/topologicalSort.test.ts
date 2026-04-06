import { describe, it, expect } from 'vitest'
import { topologicalSort } from '../engine/topologicalSort'

describe('topologicalSort', () => {
  it('returns nodes in dependency order for a linear chain', () => {
    const nodes = ['a', 'b', 'c']
    const edges = [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
    ]
    const result = topologicalSort(nodes, edges)
    expect(result.hasCycle).toBe(false)
    expect(result.sorted).toEqual(['a', 'b', 'c'])
    expect(result.cyclePath).toEqual([])
  })

  it('handles diamond dependencies', () => {
    const nodes = ['a', 'b', 'c', 'd']
    const edges = [
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'b', target: 'd' },
      { source: 'c', target: 'd' },
    ]
    const result = topologicalSort(nodes, edges)
    expect(result.hasCycle).toBe(false)
    expect(result.sorted[0]).toBe('a')
    expect(result.sorted[3]).toBe('d')
    expect(result.cyclePath).toEqual([])
  })

  it('detects cycles', () => {
    const nodes = ['a', 'b', 'c']
    const edges = [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'a' },
    ]
    const result = topologicalSort(nodes, edges)
    expect(result.hasCycle).toBe(true)
    expect(result.sorted).toEqual([])
    expect(result.cyclePath).toEqual(['a', 'b', 'c', 'a'])
  })

  it('handles disconnected nodes', () => {
    const nodes = ['a', 'b', 'c']
    const edges = [{ source: 'a', target: 'b' }]
    const result = topologicalSort(nodes, edges)
    expect(result.hasCycle).toBe(false)
    expect(result.sorted).toContain('c')
    expect(result.sorted.length).toBe(3)
    expect(result.cyclePath).toEqual([])
  })

  it('handles empty input', () => {
    const result = topologicalSort([], [])
    expect(result.hasCycle).toBe(false)
    expect(result.sorted).toEqual([])
    expect(result.cyclePath).toEqual([])
  })

  it('handles single node with no edges', () => {
    const result = topologicalSort(['a'], [])
    expect(result.hasCycle).toBe(false)
    expect(result.sorted).toEqual(['a'])
    expect(result.cyclePath).toEqual([])
  })
})
