(() => {
  window.stopIG = false;

  // Opcional: pon un ID numérico aquí solo si el HTML del perfil no lo trae
  const MANUAL_USER_ID = "";

  const pathMatch = location.pathname.match(/^\/([^\/?#]+)/);
  const LABEL = pathMatch ? pathMatch[1] : "perfil";

  const html = document.documentElement.innerHTML;
  const idMatch =
    html.match(/"profilePage_(\d+)"/) ||
    html.match(/"target_id":"(\d+)"/) ||
    html.match(/"id":"(\d+)","username":"[^"]+"/);

  const USER_ID = MANUAL_USER_ID || (idMatch ? idMatch[1] : null);
  if (!USER_ID) {
    console.error("❌ No se encontró el USER_ID. Recarga el perfil o define MANUAL_USER_ID.");
    return;
  }

  const COUNTS_TO_TRY = [100, 50, 20, 12];
  const BASE_DELAY_MS = 250;
  const JITTER_MS = 250;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const getCookie = (name) =>
    document.cookie.split("; ").find((row) => row.startsWith(name + "="))?.split("=")[1];

  const csrf = getCookie("csrftoken");
  const headers = {
    "x-requested-with": "XMLHttpRequest",
    "x-ig-app-id": "936619743392459",
    ...(csrf ? { "x-csrftoken": csrf } : {}),
  };

  async function fetchFriendships(kind) {
    let maxId = "";
    let countIdx = 0;
    let backoffMs = 15000;
    const seen = new Set();
    const users = [];

    while (!window.stopIG) {
      const count = COUNTS_TO_TRY[countIdx];
      const params = new URLSearchParams({
        count: String(count),
        search_surface: "follow_list_page",
      });
      if (maxId) params.set("max_id", maxId);

      const url = `/api/v1/friendships/${USER_ID}/${kind}/?${params.toString()}`;
      const res = await fetch(url, { headers, credentials: "include" });

      if (res.status === 400 && countIdx < COUNTS_TO_TRY.length - 1) {
        countIdx++;
        console.warn(`${kind}: count=${count} dio 400, bajando a ${COUNTS_TO_TRY[countIdx]}...`);
        continue;
      }

      if (res.status === 429) {
        console.warn(`${kind}: 429 (rate limit). Pausando ${Math.round(backoffMs / 1000)}s...`);
        await sleep(backoffMs);
        backoffMs = Math.min(backoffMs * 1.5, 90000);
        continue;
      }

      if (!res.ok) throw new Error(`${kind} HTTP ${res.status}`);
      backoffMs = 15000;

      const data = await res.json();
      for (const u of data.users || []) {
        if (!seen.has(u.username)) {
          seen.add(u.username);
          users.push({ username: u.username, full_name: u.full_name || "" });
        }
      }

      console.log(`${kind} (count=${count}): ${users.length}`);
      if (!data.next_max_id) break;
      maxId = String(data.next_max_id);
      await sleep(BASE_DELAY_MS + Math.random() * JITTER_MS);
    }

    return users;
  }

  function downloadTXT(data, filename) {
    const content = data.map((u) => `${u.username} | ${u.full_name}`).join("\n");
    const blob = new Blob(["\uFEFF" + content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  (async () => {
    const t0 = performance.now();
    try {
      console.log(`⚡ Iniciando @${LABEL} (${USER_ID}) en paralelo... (para detener: window.stopIG = true)`);
      const [followers, followings] = await Promise.all([
        fetchFriendships("followers"),
        fetchFriendships("following"),
      ]);

      const followerSet = new Set(followers.map((u) => u.username));
      const followingSet = new Set(followings.map((u) => u.username));

      const dontFollowMeBack = followings.filter((u) => !followerSet.has(u.username));
      const iDontFollowBack = followers.filter((u) => !followingSet.has(u.username));
      const mutualFollowers = followers.filter((u) => followingSet.has(u.username));

      downloadTXT(followers, `followers_${LABEL}.txt`);
      downloadTXT(followings, `followings_${LABEL}.txt`);
      downloadTXT(dontFollowMeBack, `no_me_siguen_${LABEL}.txt`);
      downloadTXT(iDontFollowBack, `no_les_sigo_${LABEL}.txt`);
      downloadTXT(mutualFollowers, `mutuos_${LABEL}.txt`);

      const sec = ((performance.now() - t0) / 1000).toFixed(1);
      const estado = window.stopIG ? "⏹️ Detenido (se descargó lo acumulado)" : "✅ Listo";
      console.log(`${estado} en ${sec}s:`, {
        followers: followers.length,
        followings: followings.length,
        dontFollowMeBack: dontFollowMeBack.length,
        iDontFollowBack: iDontFollowBack.length,
        mutualFollowers: mutualFollowers.length,
      });
    } catch (err) {
      console.error("❌ Error:", err);
    }
  })();
})();
