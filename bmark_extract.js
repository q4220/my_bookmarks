(async function () {
  "use strict";

  const data = [];
  const seen = new Set();
  let previousHeight = 0;
  let stalled = 0;
  const maxStalled = 10;
  const scrollPause = 2000;

  function getInfo(el) {
    const info = {};

    const textEl = el.querySelector('[data-testid="tweetText"]');
    info.text = textEl?.innerText?.trim() || "";

    const timeEl = el.querySelector("time");
    info.date = timeEl?.getAttribute("datetime") || timeEl?.innerText || "";

    const nameEl = el.querySelector('[data-testid="User-Name"]');
    if (nameEl) {
      const lines = nameEl.innerText.trim().split("\n");
      info.authorName = lines[0] || "";
      info.authorHandle = lines[1]?.startsWith("@") ? lines[1] : "";
    }

    const links = el.querySelectorAll('a[href*="/status/"]');
    if (links.length) {
      const href = links[0].getAttribute("href") || "";
      info.tweetUrl = "https://x.com" + href;
    }

    return info;
  }

  while (true) {
    const tweets = document.querySelectorAll('article[data-testid="tweet"]');

    tweets.forEach((tweet) => {
      const text = tweet.querySelector('[data-testid="tweetText"]')?.innerText?.trim();
      if (!text || seen.has(text)) return;
      seen.add(text);

      const entry = getInfo(tweet);
      if (entry.text && entry.tweetUrl) {
        data.push({
          text: entry.text,
          tweetUrl: entry.tweetUrl,
          authorName: entry.authorName,
          authorHandle: entry.authorHandle,
          date: entry.date,
        });
      }
    });

    console.log(`Captured so far: ${data.length}`);

    window.scrollBy(0, window.innerHeight * 0.9);
    await new Promise((r) => setTimeout(r, scrollPause));

    const currHeight = document.body.scrollHeight;
    if (currHeight === previousHeight) {
      stalled++;
      if (stalled >= maxStalled) break;
    } else {
      stalled = 0;
      previousHeight = currHeight;
    }
  }

  if (data.length === 0) {
    console.log("No bookmarks found — ensure you're on https://x.com/i/bookmarks");
    return;
  }

  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `x-bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();

  console.log(`Downloaded ${data.length} bookmarks.`);
})();
