/**
 * Basic tests for IoT Health Sui integrations
 */

import { version } from '../index'

describe('IoT Health Sui Integrations', () => {
  it('should export version', () => {
    expect(version).toBe('1.0.0')
  })
})