/** Recency + engagement rank used by the For you feed (mirrors SQL). */
export function forYouScore(input: {
  likeCount: number;
  repostCount: number;
  replyCount: number;
  createdAt: Date | string;
  now?: Date;
}): number {
  const created = typeof input.createdAt === "string" ? new Date(input.createdAt) : input.createdAt;
  const now = input.now ?? new Date();
  const hours = Math.max(0, (now.getTime() - created.getTime()) / 3_600_000);
  const engagement = Math.log(
    1 + input.likeCount + 2 * input.repostCount + 1.5 * input.replyCount,
  );
  return engagement / Math.pow(hours + 2, 1.5);
}

export function gccWeight(input: {
  isKsa: boolean;
  isGcc: boolean;
  isConsulting: boolean;
  sourceWeight: number;
}): number {
  return (
    input.sourceWeight +
    (input.isKsa ? 5 : 0) +
    (input.isGcc ? 3 : 0) +
    (input.isConsulting ? 2 : 0)
  );
}
