import { normalizeStatus } from "./models";

// describe: the thing that we are checking
describe('normalizeStatus', () => {
    // it: one fact about 'it', usually written as a sentence.
    it('turns capital letters into lowercase letters', () => {
        // expect: call the function, and indicating what must come back
        expect(normalizeStatus('ACTIVE')).toBe('active');
    });
    it('turns "On Hold" into on-hold', () => {
        expect(normalizeStatus('On Hold')).toBe('on-hold');
    });
    it('gives unknown for a word it is not familiar with', () => {
        expect(normalizeStatus('pending approval')).toBe('unknown');
    });
    it('gives unknown for something that is not text', () => {
        expect(normalizeStatus(null)).toBe('unknown');
    });
});