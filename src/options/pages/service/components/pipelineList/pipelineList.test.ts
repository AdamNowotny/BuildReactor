import { describe, expect, it } from 'vitest';
import { splitMatches } from './pipelineList';

describe('splitMatches', () => {
    it('returns whole name when no filter', () => {
        expect(splitMatches('build', undefined)).toEqual([
            { isMatch: false, text: 'build' },
        ]);
    });

    it('marks case-insensitive matches keeping original case', () => {
        expect(splitMatches('Build-build', 'BUILD')).toEqual([
            { isMatch: true, text: 'Build' },
            { isMatch: false, text: '-' },
            { isMatch: true, text: 'build' },
        ]);
    });

    it('treats regex characters as plain text', () => {
        expect(splitMatches('a (b) .c', '(')).toEqual([
            { isMatch: false, text: 'a ' },
            { isMatch: true, text: '(' },
            { isMatch: false, text: 'b) .c' },
        ]);
        expect(splitMatches('abc', '.')).toEqual([{ isMatch: false, text: 'abc' }]);
        expect(splitMatches('a\\b[c]', '\\b[')).toEqual([
            { isMatch: false, text: 'a' },
            { isMatch: true, text: '\\b[' },
            { isMatch: false, text: 'c]' },
        ]);
    });

    it('returns only a match when whole name matches', () => {
        expect(splitMatches('build', 'build')).toEqual([{ isMatch: true, text: 'build' }]);
    });

    it('keeps HTML in names as text', () => {
        expect(splitMatches('<img src=x>', 'img')).toEqual([
            { isMatch: false, text: '<' },
            { isMatch: true, text: 'img' },
            { isMatch: false, text: ' src=x>' },
        ]);
    });
});
