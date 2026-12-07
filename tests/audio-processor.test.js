import { describe, it, expect } from 'vitest'
import AudioProcessor from '../index.js'
import { AudioFeatures } from '../src/audio/index.js'
import spectralFlux from '../src/audio/spectralFlux.js'
import { uniform, silence, randomSpectrum } from './helpers.js'

describe('AudioProcessor', () => {
    it('creates an instance with all audio features as methods', () => {
        const processor = new AudioProcessor()
        for (const feature of AudioFeatures) {
            expect(typeof processor[feature]).toBe('function')
        }
    })

    it('has exactly the expected number of feature methods', () => {
        const processor = new AudioProcessor()
        const methods = AudioFeatures.filter((f) => typeof processor[f] === 'function')
        expect(methods.length).toBe(AudioFeatures.length)
    })

    describe('feature method return format', () => {
        it('returns an object with value and stats', () => {
            const processor = new AudioProcessor()
            const result = processor.energy(uniform())
            expect(result).toHaveProperty('value')
            expect(result).toHaveProperty('stats')
            expect(typeof result.value).toBe('number')
        })

        it('stats object contains all StatTypes fields', () => {
            const processor = new AudioProcessor()
            const result = processor.energy(uniform())
            expect(result.stats).toHaveProperty('mean')
            expect(result.stats).toHaveProperty('median')
            expect(result.stats).toHaveProperty('standardDeviation')
            expect(result.stats).toHaveProperty('zScore')
            expect(result.stats).toHaveProperty('normalized')
            expect(result.stats).toHaveProperty('min')
            expect(result.stats).toHaveProperty('max')
            expect(result.stats).toHaveProperty('slope')
            expect(result.stats).toHaveProperty('intercept')
            expect(result.stats).toHaveProperty('rSquared')
        })

        it('also returns analyzer and statCalculator in result', () => {
            const processor = new AudioProcessor()
            const result = processor.energy(uniform())
            expect(result).toHaveProperty('analyzer')
            expect(result).toHaveProperty('statCalculator')
            expect(typeof result.analyzer).toBe('function')
            expect(typeof result.statCalculator).toBe('function')
        })
    })

    describe('statefulness', () => {
        it('stats update across multiple calls', () => {
            const processor = new AudioProcessor()
            processor.energy(uniform(1024, 100))
            processor.energy(uniform(1024, 200))
            const result = processor.energy(uniform(1024, 150))
            // After 3 calls, mean should reflect all 3 values
            expect(result.stats.mean).not.toBe(result.value)
        })

        it('each feature has independent state', () => {
            const processor = new AudioProcessor()
            processor.energy(uniform(1024, 100))
            processor.energy(uniform(1024, 200))

            // rms has not been called yet, should have fresh stats
            const rmsResult = processor.rms(uniform(1024, 128))
            expect(rmsResult.stats.mean).toBe(rmsResult.value)
        })

        it('spectralFlux detects the change from silence to signal', () => {
            const processor = new AudioProcessor()
            processor.spectralFlux(silence())
            const result = processor.spectralFlux(uniform(1024, 100))
            // Second call should detect change from silence to signal
            expect(result.value).toBeGreaterThan(0)
        })

        it('spectralFlux compares against the previous spectrum after a non-silent frame', () => {
            const processor = new AudioProcessor()
            processor.spectralFlux(uniform(1024, 100))
            const result = processor.spectralFlux(uniform(1024, 150))
            expect(result.value).toBe(spectralFlux(uniform(1024, 150), uniform(1024, 100)))
        })

        it('spectralFlux keeps its own copy when the caller reuses one buffer', () => {
            const processor = new AudioProcessor()
            const buffer = uniform(1024, 100)
            processor.spectralFlux(buffer)
            buffer.fill(150)
            const result = processor.spectralFlux(buffer)
            expect(result.value).toBe(spectralFlux(uniform(1024, 150), uniform(1024, 100)))
        })
    })

    describe('all features produce numeric output', () => {
        const processor = new AudioProcessor()
        const fft = randomSpectrum()

        for (const feature of AudioFeatures) {
            it(`${feature} returns a numeric value`, () => {
                const result = processor[feature](fft)
                expect(typeof result.value).toBe('number')
                expect(isNaN(result.value)).toBe(false)
                expect(isFinite(result.value)).toBe(true)
            })
        }
    })

    describe('all features handle silence', () => {
        for (const feature of AudioFeatures) {
            it(`${feature} does not throw on silence`, () => {
                const processor = new AudioProcessor()
                expect(() => processor[feature](silence())).not.toThrow()
            })
        }
    })

    describe('all features handle small FFT sizes', () => {
        for (const feature of AudioFeatures) {
            it(`${feature} works with 8-bin FFT`, () => {
                const processor = new AudioProcessor()
                const smallFft = uniform(8, 128)
                expect(() => processor[feature](smallFft)).not.toThrow()
                const result = processor[feature](smallFft)
                expect(typeof result.value).toBe('number')
            })
        }
    })
})
