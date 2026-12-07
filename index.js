import { StatTypes, makeCalculateStats } from './src/utils/calculateStats.js'
export * from './src/audio/index.js'
export { makeOnsetDetector, defaultOnsetConfig } from './src/utils/onset.js'
export { makeOnsetEnvelope, defaultEnvelopeConfig, envelopeFrom } from './src/utils/onsetEnvelope.js'
export { applyKaiserWindow } from './src/utils/applyKaiserWindow.js'
export { StatTypes, makeCalculateStats } from './src/utils/calculateStats.js'
import * as audio from './src/audio/index.js'

class AudioProcessor {
    constructor() {
        const { AudioFeatures } = audio
        this.state = AudioFeatures.reduce((acc, feature) => {
            acc[feature] = {
                analyzer: audio[feature],
                statCalculator: makeCalculateStats(),
            }
            return acc
        }, {})
        for (const feature of AudioFeatures) {
            this[feature] = (fft) => {
                const { previousFft, statCalculator, analyzer } = this.state[feature]
                const value = analyzer(fft, previousFft)
                if (analyzer.length > 1) this.state[feature].previousFft = Float32Array.from(fft)
                this.state[feature].previousValue = value
                this.state[feature].stats = statCalculator(value)
                return { value, ...this.state[feature] }
            }
        }
    }
}
export default AudioProcessor
