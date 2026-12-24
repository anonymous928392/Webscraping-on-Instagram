(() => {
  // 1. Enter the target @username (without @). Optional: set TARGET_USER_ID as a manual fallback.
  const TARGET_USERNAME = "target_username"; // Replace with the @username (without @)
  const TARGET_USER_ID = ""; // optional numeric fallback

  // 2. Options
  const DOC_ID = "29794010376906065"; // PolarisStoriesV3ReelPageStandaloneQuery
  const DOWNLOAD_JSON = true;

  const getCookie = (name) =>
    document.cookie.split("; ").find((r) => r.startsWith(name + "="))?.split("=")[1];

  const computeJazoest = (fbDtsg) => {
    if (!fbDtsg) return "";
    let sum = 0;
    for (let i = 0; i < fbDtsg.length; i++) sum += fbDtsg.charCodeAt(i);
    return "2" + sum;
  };

  const getSessionTokens = () => {
    const html = document.documentElement.innerHTML;
    const fbDtsg =
      (typeof window.require === "function" && window.require("DTSGInitialData")?.token) ||
      html.match(/"DTSGInitialData",\[\],\{"token":"([^"]+)"/)?.[1] ||
      html.match(/"dtsg":\{"token":"([^"]+)"/)?.[1] ||
      "";
    const lsd =
      (typeof window.require === "function" && window.require("LSD")?.token) ||
      html.match(/"LSD",\[\],\{"token":"([^"]+)"/)?.[1] ||
      "";
    const av =
      html.match(/"actorID":"(\d+)"/)?.[1] ||
      html.match(/"viewerId":"(\d+)"/)?.[1] ||
      getCookie("ds_user_id") ||
      "";
    return {
      fbDtsg,
      lsd,
      av,
      jazoest: computeJazoest(fbDtsg),
      csrf: getCookie("csrftoken") || "",
    };
  };

  const extractIdFromHtml = (html, user) => {
    const u = user.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(`"username":"${u}"[^}]*"id":"(\\d+)"`, "i"),
      new RegExp(`"id":"(\\d+)"[^}]*"username":"${u}"`, "i"),
      new RegExp(`"user_id":"(\\d+)"[^}]*"username":"${u}"`, "i"),
      new RegExp(`"pk":"(\\d+)"[^}]*"username":"${u}"`, "i"),
      /"profilePage_(\d+)"/,
      /"target_id":"(\d+)"/,
    ];
    for (const rx of patterns) {
      const m = html.match(rx);
      if (m?.[1]) return m[1];
    }
    return null;
  };

  async function resolveUserId(username) {
    const clean = String(username || "").trim().replace(/^@/, "");
    if (!clean) return null;

    // 1. Direct profile HTML fetch (works from any Instagram tab)
    try {
      const res = await fetch(`/${encodeURIComponent(clean)}/`, {
        credentials: "include",
        headers: { "x-ig-app-id": "936619743392459" },
      });
      if (res.ok) {
        const html = await res.text();
        const id = extractIdFromHtml(html, clean);
        if (id) return id;
      }
    } catch (_) {}

    // 2. Current DOM fallback (if already on the profile page)
    const domId = extractIdFromHtml(document.documentElement.innerHTML, clean);
    if (domId) return domId;

    return null;
  }

  function extractReelData(data, fallbackId) {
    const standaloneReels = data?.data?.xdt_api__v1__feed__reels_media?.reels_media;
    if (Array.isArray(standaloneReels) && standaloneReels.length) return standaloneReels[0];

    const connEdges = data?.data?.xdt_api__v1__feed__reels_media__connection?.edges;
    if (Array.isArray(connEdges) && connEdges.length) return connEdges[0]?.node || null;

    const legacyEdges = data?.data?.xdt_api__v1__feed__reels_media?.edges;
    if (Array.isArray(legacyEdges) && legacyEdges.length) return legacyEdges[0]?.node || null;

    return { id: fallbackId, items: [], user: null };
  }

  (async () => {
    try {
      const cleanUsername = String(TARGET_USERNAME || "").trim().replace(/^@/, "");
      const tokens = getSessionTokens();

      if (!tokens.fbDtsg || !tokens.lsd) {
        console.error("Failed to read fb_dtsg or lsd. Refresh Instagram (F5) and retry.", tokens);
        return;
      }

      let targetUserId = String(TARGET_USER_ID || "").trim();
      if (!targetUserId) {
        console.log(`Resolving USER_ID for @${cleanUsername} from profile HTML...`);
        targetUserId = await resolveUserId(cleanUsername);
      }

      if (!targetUserId || !/^\d+$/.test(targetUserId)) {
        console.error(
          `Could not resolve USER_ID for @${cleanUsername}. Set TARGET_USER_ID manually.`
        );
        return;
      }

      console.log(`Resolved @${cleanUsername} -> ID ${targetUserId}`);

      const variables = {
        reel_ids_arr: [targetUserId],
        __relay_internal__pv__PolarisCommunityNoteStoriesLabelEnabledrelayprovider: true,
        __relay_internal__pv__PolarisLegalReportEnabledrelayprovider: false,
      };

      const body = new URLSearchParams({
        av: tokens.av,
        __d: "www",
        __user: "0",
        __a: "1",
        __comet_req: "7",
        fb_dtsg: tokens.fbDtsg,
        jazoest: tokens.jazoest,
        lsd: tokens.lsd,
        fb_api_caller_class: "RelayModern",
        fb_api_req_friendly_name: "PolarisStoriesV3ReelPageStandaloneQuery",
        variables: JSON.stringify(variables),
        server_timestamps: "true",
        doc_id: DOC_ID,
      });

      const res = await fetch("/api/graphql", {
        method: "POST",
        credentials: "include",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "x-fb-friendly-name": "PolarisStoriesV3ReelPageStandaloneQuery",
          "x-ig-app-id": "936619743392459",
          ...(tokens.csrf ? { "x-csrftoken": tokens.csrf } : {}),
        },
        body: body.toString(),
      });

      const data = await res.json();
      const reel = extractReelData(data, targetUserId);
      const items = reel?.items || [];
      const realUsername = reel?.user?.username || cleanUsername || targetUserId;

      const summary = items.map((item, i) => ({
        story: i + 1,
        id: item.id,
        type: item.media_type === 2 ? "video" : "image",
        url: item.video_versions?.[0]?.url || item.image_versions2?.candidates?.[0]?.url || null,
        links: (item.story_link_stickers || []).map((s) => s?.story_link?.url).filter(Boolean),
        mentions: (item.story_bloks_stickers || [])
          .map((s) => s?.bloks_sticker?.sticker_data?.ig_mention?.username)
          .filter(Boolean),
      }));

      window.__igStories = {
        username: realUsername,
        userId: targetUserId,
        seen: reel?.seen ?? null,
        summary,
        raw: data,
      };

      console.log(`@${realUsername}: ${items.length} story item(s)`, summary);

      if (DOWNLOAD_JSON) {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `stories_${realUsername}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Error:", err);
    }
  })();
})();
