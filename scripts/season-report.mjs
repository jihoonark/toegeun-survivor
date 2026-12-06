// 시즌 반응 확인 (읽기 전용): "퇴근서바이버" 영상 전부의 조회수·좋아요·댓글 수와 댓글 전체(검토 대기 포함)를 보여 준다
//   node scripts/season-report.mjs
// 아무것도 올리거나 고치지 않는다
import { youtube, myChannel } from './lib/google.js';
import { CONFIG } from '../src/config.js';

const squash = (s) => s.replace(/\s+/g, '');
const channel = await myChannel();
const list = [];
let pageToken;
do {
  const page = await youtube('GET', 'playlistItems', { part: 'snippet', playlistId: channel.uploads, maxResults: '50', ...(pageToken && { pageToken }) });
  list.push(...(page.items ?? []));
  pageToken = page.nextPageToken;
} while (pageToken);
const keyword = squash(CONFIG.bot.videoKeyword);
const videos = list
  .map((i) => ({ id: i.snippet.resourceId.videoId, title: i.snippet.title, at: i.snippet.publishedAt }))
  .filter((v) => squash(v.title).includes(keyword) || v.title.includes('퇴근 서바이버'));

const stats = {};
for (let i = 0; i < videos.length; i += 50) {
  const ids = videos.slice(i, i + 50).map((v) => v.id).join(',');
  const { items } = await youtube('GET', 'videos', { part: 'statistics,contentDetails', id: ids });
  for (const it of items ?? []) stats[it.id] = { ...it.statistics, duration: it.contentDetails.duration };
}

const out = [];
for (const v of videos) {
  const s = stats[v.id] ?? {};
  const comments = [];
  for (const moderationStatus of ['published', 'heldForReview', 'likelySpam']) {
    let token;
    do {
      let page;
      try {
        page = await youtube('GET', 'commentThreads', { part: 'snippet,replies', videoId: v.id, maxResults: '100', moderationStatus, ...(token && { pageToken: token }) });
      } catch (e) {
        comments.push({ status: moderationStatus, error: String(e.message ?? e) });
        break;
      }
      for (const t of page.items ?? []) {
        const top = t.snippet.topLevelComment.snippet;
        comments.push({
          status: moderationStatus,
          author: top.authorDisplayName,
          mine: top.authorChannelId?.value === channel.id,
          text: top.textOriginal,
          at: top.publishedAt,
          replies: (t.replies?.comments ?? []).map((r) => ({ author: r.snippet.authorDisplayName, mine: r.snippet.authorChannelId?.value === channel.id, text: r.snippet.textOriginal })),
        });
      }
      token = page.nextPageToken;
    } while (token);
  }
  out.push({ title: v.title, at: v.at.slice(0, 10), duration: s.duration, views: s.viewCount, likes: s.likeCount, commentCount: s.commentCount, comments });
}
// 파일 경로를 주면 UTF-8 파일로 쓴다 (윈도우 콘솔로 넘기면 한글이 깨진다)
const text = JSON.stringify(out, null, 1);
if (process.argv[2]) (await import('node:fs')).writeFileSync(process.argv[2], text, 'utf8');
else console.log(text);
