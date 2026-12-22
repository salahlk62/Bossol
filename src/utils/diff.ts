import { DiffPart } from '../types';

/**
 * Computes a visual word-level diff between original and updated strings
 * using Longest Common Subsequence (LCS) approach on words.
 */
export function computeWordDiff(original: string, updated: string): DiffPart[] {
  if (original === updated) {
    return [{ type: 'unchanged', value: original }];
  }
  if (!original) {
    return [{ type: 'added', value: updated }];
  }
  if (!updated) {
    return [{ type: 'removed', value: original }];
  }

  // Tokenize into words and whitespace
  const tokenize = (str: string) => str.match(/\S+|\s+/g) || [];
  const origTokens = tokenize(original);
  const updatedTokens = tokenize(updated);

  // Compute LCS matrix
  const m = origTokens.length;
  const n = updatedTokens.length;

  // Optimization: for very long strings (> 400 tokens), fallback to chunked diff to keep UI 60fps
  if (m * n > 250000) {
    return [
      { type: 'removed', value: original },
      { type: 'added', value: updated },
    ];
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (origTokens[i - 1] === updatedTokens[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const rawDiff: DiffPart[] = [];
  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && origTokens[i - 1] === updatedTokens[j - 1]) {
      rawDiff.unshift({ type: 'unchanged', value: origTokens[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      rawDiff.unshift({ type: 'added', value: updatedTokens[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      rawDiff.unshift({ type: 'removed', value: origTokens[i - 1] });
      i--;
    }
  }

  // Merge contiguous segments of the same type
  const merged: DiffPart[] = [];
  for (const part of rawDiff) {
    if (merged.length > 0 && merged[merged.length - 1].type === part.type) {
      merged[merged.length - 1].value += part.value;
    } else {
      merged.push({ ...part });
    }
  }

  return merged;
}
