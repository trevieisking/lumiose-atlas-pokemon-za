const SITE="https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site";

const PROJECT=Deno.env.get("SUPABASE_URL");

const SELF=new URL(PROJECT).origin;

const SECRET=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const GITHUB = "https://trevieisking.github.io";
const STORAGE = PROJECT + "/storage/v1";
const PHOTO_BUCKET = "stream-bandit-profile-gallery";
const PHOTO_FOLDER = "atlas-contact-reports";
const MAX_PHOTO_BYTES = 1024 * 1024;
const MAX_UPLOAD_BYTES = MAX_PHOTO_BYTES + 16 * 1024;
const PHOTO_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const serviceHeaders = { "apikey": SECRET, "authorization": "Bearer " + SECRET };

const ADMIN_HTML="<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Pokémon Atlas — Private Feedback Admin</title>\n<style nonce=\"__NONCE__\">\n:root{font-family:system-ui,-apple-system,\"Segoe UI\",sans-serif;color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f3f5f8;color:#162234}main{max-width:940px;margin:30px auto;padding:0 16px}h1{font-size:1.7rem;margin:0 0 4px}.sub{color:#536273;margin:0 0 24px}section,.report{background:white;border:1px solid #dce1e8;border-radius:12px;padding:20px;margin-bottom:16px;box-shadow:0 2px 9px #1828380a}label{display:block;font-weight:650;margin:10px 0 4px}input{width:100%;max-width:460px;padding:12px;border:1px solid #b7c4d3;border-radius:8px;font:inherit}button{padding:11px 18px;background:#2f5fc6;color:white;border:0;border-radius:8px;font:inherit;font-weight:650;cursor:pointer;margin:16px 12px 4px 0}button:disabled{opacity:.55;cursor:wait}.secondary{background:#e8edf5;color:#21334a}.hidden{display:none}#status{min-height:24px;white-space:pre-wrap}.report h2{font-size:1.05rem;margin:0 0 12px;overflow-wrap:anywhere}.meta{color:#516273;font-size:.9rem;margin-bottom:10px}.message{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}#total{color:#536273}.controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap}@media(max-width:600px){main{margin:18px auto}section,.report{padding:16px}}\n</style></head>\n<body><main><h1>Pokémon Atlas feedback</h1><p class=\"sub\">Private owner-only submissions · Date, category, page and message</p>\n<section id=\"login-panel\"><form id=\"login\"><h2>Sign in as Stream Bandit owner</h2>\n<label for=\"email\">Email</label><input id=\"email\" type=\"email\" autocomplete=\"username\" required>\n<label for=\"password\">Password</label><input id=\"password\" type=\"password\" autocomplete=\"current-password\" required>\n<div><button id=\"login-button\" type=\"submit\">Sign in securely</button></div></form></section>\n<section class=\"hidden\" id=\"reports-panel\"><div class=\"controls\"><strong>Saved feedback</strong><span id=\"total\"></span><button class=\"secondary\" id=\"logout\" type=\"button\">Sign out</button></div><p>Newest submissions appear first. Older reports remain available below.</p></section>\n<p id=\"status\" role=\"status\" aria-live=\"polite\"></p><div id=\"reports\" aria-label=\"Feedback submissions\"></div>\n<button id=\"more\" class=\"hidden\" type=\"button\">Load older submissions</button>\n</main><script nonce=\"__NONCE__\">\n\"use strict\";\nconst publicKey=__PUBLIC_KEY__;\nconst root=document.getElementById(\"reports\");\nconst status=document.getElementById(\"status\");\nconst loginPanel=document.getElementById(\"login-panel\");\nconst reportsPanel=document.getElementById(\"reports-panel\");\nconst more=document.getElementById(\"more\");\nlet token=\"\";let offset=0;\nfunction line(label,value){const div=document.createElement(\"div\");div.className=\"meta\";div.textContent=label+\": \"+String(value??\"\");return div;}\nfunction renderReport(report){\n  const article=document.createElement(\"article\");article.className=\"report\";\n  const title=document.createElement(\"h2\");title.textContent=\"Report #\"+String(report.id);article.append(title);\n  article.append(line(\"Date\",new Date(report.created_at).toLocaleString(\"en-GB\",{dateStyle:\"medium\",timeStyle:\"short\"})));\n  article.append(line(\"Category\",report.category));article.append(line(\"Page\",report.page));\n  const label=document.createElement(\"strong\");label.textContent=\"Message\";article.append(label);\n  const message=document.createElement(\"div\");message.className=\"message\";message.textContent=report.details;article.append(message);\n  root.append(article);\n}\nasync function loadReports(){\n  more.disabled=true;status.textContent=\"Loading reports…\";\n  try{\n    const url=new URL(location.href);url.search=\"\";url.searchParams.set(\"view\",\"admin_reports\");url.searchParams.set(\"offset\",String(offset));\n    const res=await fetch(url.toString(),{headers:{\"Authorization\":\"Bearer \"+token},\"cache\":\"no-store\"});\n    if(!res.ok)throw new Error(res.status===403?\"This account is not authorized to view feedback.\":\"Could not load reports (\"+res.status+\").\");\n    const data=await res.json();if(!Array.isArray(data.reports))throw new Error(\"Unexpected response\");\n    for(const report of data.reports)renderReport(report);\n    offset+=data.reports.length;document.getElementById(\"total\").textContent=typeof data.total===\"number\"?\"(\"+data.total+\" saved)\":\"(\"+offset+\" loaded)\";\n    more.classList.toggle(\"hidden\",data.reports.length<100 || (typeof data.total===\"number\" && offset>=data.total));\n    status.textContent=offset===0?\"No feedback submissions yet.\":\"Reports loaded securely.\";\n  }catch(error){status.textContent=error.message||\"Unable to load feedback.\"}finally{more.disabled=false}\n}\ndocument.getElementById(\"login\").addEventListener(\"submit\",async function(event){\n  event.preventDefault();const button=document.getElementById(\"login-button\");button.disabled=true;status.textContent=\"Signing in…\";\n  try{\n    const res=await fetch(\"/auth/v1/token?grant_type=password\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\",\"apikey\":publicKey},body:JSON.stringify({email:document.getElementById(\"email\").value.trim(),password:document.getElementById(\"password\").value})});\n    const data=await res.json();if(!res.ok||!data.access_token)throw new Error(\"Could not sign in. Check your Stream Bandit email and password.\");\n    token=data.access_token;document.getElementById(\"password\").value=\"\";loginPanel.classList.add(\"hidden\");reportsPanel.classList.remove(\"hidden\");root.replaceChildren();offset=0;await loadReports();\n  }catch(error){status.textContent=error.message||\"Sign-in unsuccessful.\"}finally{button.disabled=false}\n});\nmore.addEventListener(\"click\",loadReports);\ndocument.getElementById(\"logout\").addEventListener(\"click\",()=>{token=\"\";offset=0;root.replaceChildren();loginPanel.classList.remove(\"hidden\");reportsPanel.classList.add(\"hidden\");more.classList.add(\"hidden\");status.textContent=\"Signed out.\";});\n</script></body></html>";

const FORM_HTML="<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Pokémon Atlas — Send Feedback</title><style nonce=\"__NONCE__\">\n:root{font-family:system-ui,-apple-system,\"Segoe UI\",sans-serif;color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f3f5f8;color:#162234}main{max-width:650px;margin:34px auto;padding:0 18px}h1{font-size:1.6rem}p{color:#536273;line-height:1.55}form{background:#fff;border:1px solid #dce1e8;border-radius:12px;padding:22px}label{font-weight:650;display:block;margin:14px 0 5px}select,input,textarea{width:100%;font:inherit;padding:12px;border:1px solid #b7c4d3;border-radius:8px}textarea{min-height:155px;resize:vertical}button{margin:17px 0 0;padding:12px 19px;background:#2f5fc6;border:0;border-radius:8px;color:white;font:inherit;font-weight:650;cursor:pointer}button:disabled{opacity:.6}.honeypot{position:absolute;left:-9999px}#status{font-weight:650;min-height:1.4em;margin-top:12px}\n</style></head><body><main><h1>Help improve the Pokémon Atlas</h1>\n<p>Tell us about anything missing, incorrect or difficult to find. Your feedback is stored directly and privately. No email activation is needed.</p>\n<form id=\"form\"><label for=\"page\">Guide page</label><input id=\"page\" required maxlength=\"160\" value=\"/\">\n<label for=\"category\">Feedback category</label><select id=\"category\"><option value=\"stuck\">I'm stuck</option><option value=\"missing\">Something's missing</option><option value=\"incorrect\">Information is incorrect</option><option value=\"other\">Other feedback</option></select>\n<label for=\"details\">Your message</label><textarea id=\"details\" required minlength=\"10\" maxlength=\"1500\" placeholder=\"Explain where you are and what happened…\"></textarea>\n<div class=\"honeypot\" aria-hidden=\"true\"><label for=\"honey\">Leave this blank</label><input id=\"honey\" tabindex=\"-1\" autocomplete=\"off\"></div>\n<button id=\"send\" type=\"submit\">Send feedback</button><p id=\"status\" role=\"status\" aria-live=\"polite\"></p>\n</form></main><script nonce=\"__NONCE__\">\n\"use strict\";const queryPage=new URLSearchParams(location.search).get(\"page\");\nif(queryPage)document.getElementById(\"page\").value=queryPage;\ndocument.getElementById(\"form\").addEventListener(\"submit\",async function(event){\n event.preventDefault();const button=document.getElementById(\"send\");const status=document.getElementById(\"status\");\n button.disabled=true;status.textContent=\"Saving feedback…\";\n try{\n  const res=await fetch(location.pathname,{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({kind:\"report\",page:document.getElementById(\"page\").value.trim(),category:document.getElementById(\"category\").value,details:document.getElementById(\"details\").value.trim(),honey:document.getElementById(\"honey\").value})});\n  const data=await res.json();if(!res.ok||data.saved!==true)throw new Error(data.error||\"Feedback could not be saved. Please try again.\");\n  status.textContent=\"✓ Thank you! Your feedback was saved successfully.\";document.getElementById(\"details\").value=\"\";\n }catch(error){status.textContent=\"Could not save your feedback: \"+(error.message||\"Please try again.\");}\n finally{button.disabled=false}\n});\n</script></body></html>";

function jsonReply(data, status = 200, origin = SITE) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": origin, "vary": "Origin", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

function htmlReply(documentHTML, needsKey = false) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const key = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const html = documentHTML.replaceAll("__NONCE__", nonce).replace("__PUBLIC_KEY__", JSON.stringify(key));
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; script-src 'nonce-" + nonce + "'; style-src 'nonce-" + nonce + "'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
}

function validPage(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 160 && /^\/(?:[a-z0-9-]+(?:\.html)?(?:\/[a-z0-9-]+(?:\.html)?)*)?(?:#[a-z0-9-]+)?$/i.test(value);
}

function validReport(input) {
  return input && typeof input === "object" && input.kind === "report" &&
    validPage(input.page) && !input.honey &&
    ["stuck", "missing", "incorrect", "other"].includes(input.category) &&
    typeof input.details === "string" && input.details.trim().length >= 10 &&
    input.details.trim().length <= 1500;
}

async function readPhotoForm(req, contentType) {
  if (!req.body || Number(req.headers.get("content-length")) > MAX_UPLOAD_BYTES) {
    throw new RangeError("Photo upload too large");
  }
  const reader = req.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > MAX_UPLOAD_BYTES) {
        await reader.cancel();
        throw new RangeError("Photo upload too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return await new Response(new Blob(chunks), {headers: {"content-type": contentType}}).formData();
}

async function savePhotoReport(req, contentType, origin) {
  let form;
  try {
    form = await readPhotoForm(req, contentType);
  } catch (error) {
    return error instanceof RangeError
      ? jsonReply({error: "The photo must be under 1 MB after compression."}, 413, origin)
      : jsonReply({error: "The photo upload could not be read."}, 400, origin);
  }
  const input = Object.fromEntries(form);
  if (!validReport(input) || (origin === GITHUB && !input.page.startsWith("/lumiose-atlas-pokemon-za/"))) {
    return jsonReply({error: "Check the page, category and message (10–1500 characters)."}, 400, origin);
  }
  const photo = input.photo;
  if (form.getAll("photo").length !== 1 || typeof input.photoId !== "string" ||
      !PHOTO_ID.test(input.photoId) || !(photo instanceof File) ||
      photo.type !== "image/jpeg" || photo.size < 6 || photo.size > MAX_PHOTO_BYTES) {
    return jsonReply({error: "Attach one JPEG photo of up to 1 MB."}, 400, origin);
  }
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 ||
      bytes.at(-2) !== 255 || bytes.at(-1) !== 217) {
    return jsonReply({error: "The attachment could not be read as a JPEG photo."}, 400, origin);
  }
  // A stable path lets the browser retry a photo report after a lost response.
  const photoPath = PHOTO_FOLDER + "/" + input.photoId + ".jpg";
  const objectUrl = STORAGE + "/object/" + PHOTO_BUCKET + "/" + photoPath;
  const upload = await fetch(objectUrl, {
    method: "POST",
    headers: {...serviceHeaders, "content-type": "image/jpeg", "x-upsert": "false", "cache-control": "private, no-store"},
    body: bytes,
    signal: AbortSignal.timeout(8000)
  });
  if (!upload.ok && upload.status !== 409) {
    const error = await upload.json().catch(() => null);
    if (error?.error !== "Duplicate" && error?.code !== "ResourceAlreadyExists") {
      throw new Error("Photo storage failed: " + upload.status);
    }
  }
  const data = {
    page: input.page, category: input.category, details: input.details.trim(),
    email_status: "stored_directly", photo_path: photoPath
  };
  const saved = await fetch(PROJECT + "/rest/v1/atlas_reports?on_conflict=photo_path", {
    method: "POST",
    headers: {...serviceHeaders, "content-type": "application/json", "prefer": "resolution=ignore-duplicates,return=representation"},
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(8000)
  });
  if (!saved.ok) {
    // Delete only this request's newly uploaded object after a definite database rejection.
    // On ambiguous failures a retry uses the existing object and report key.
    if (upload.ok && saved.status >= 400 && saved.status < 500) {
      const cleanup = await fetch(objectUrl, {method: "DELETE", headers: serviceHeaders, signal: AbortSignal.timeout(4000)});
      if (!cleanup.ok) console.error("Atlas photo cleanup failed:", cleanup.status);
    }
    throw new Error("Unable to store photo report: " + saved.status);
  }
  const rows = await saved.json();
  if (!Array.isArray(rows) || (rows.length && !Number.isSafeInteger(rows[0].id))) {
    throw new Error("Photo report database insert not confirmed");
  }
  return jsonReply({saved: true, message: "Thank you! Your feedback has been saved."}, 201, origin);
}

async function signReportPhotos(records) {
  const paths = records.map(row => row.photo_path).filter(Boolean);
  if (!paths.length) return new Map();
  const response = await fetch(STORAGE + "/object/sign/" + PHOTO_BUCKET, {
    method: "POST",
    headers: {...serviceHeaders, "content-type": "application/json"},
    body: JSON.stringify({paths, expiresIn: 900}),
    signal: AbortSignal.timeout(4000)
  });
  if (!response.ok) throw new Error("Report photo signing failed: " + response.status);
  const links = await response.json();
  const signed = new Map();
  for (const {path, signedURL} of links) {
    const prefix = "/object/sign/" + PHOTO_BUCKET + "/" + path + "?token=";
    if (typeof signedURL === "string" && signedURL.startsWith(prefix)) {
      signed.set(path, STORAGE + signedURL);
    }
  }
  return signed;
}

async function isOwner(authHeader) {
  if (!/^Bearer [A-Za-z0-9._-]{40,8192}$/.test(authHeader || "")) return false;
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY");
  const userRequest = await fetch(PROJECT + "/auth/v1/user", { headers: { "apikey": publicKey, "authorization": authHeader } });
  if (!userRequest.ok) return false;
  const user = await userRequest.json();
  if (!user || typeof user.id !== "string" || !/^[0-9a-f-]{36}$/i.test(user.id)) return false;
  const owners = await fetch(PROJECT + "/rest/v1/sb_profiles?select=id&id=eq." + encodeURIComponent(user.id) + "&role=eq.admin&admin_level=eq.owner&limit=1", { headers: { "apikey": SECRET, "authorization": "Bearer " + SECRET } });
  if (!owners.ok) throw new Error("Owner authorization unavailable: " + owners.status);
  const rows = await owners.json();
  return Array.isArray(rows) && rows.length === 1;
}

async function adminReports(req, url, origin) {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return jsonReply({ error: "Sign in required" }, 401, origin);
  if (!(await isOwner(auth))) return jsonReply({ error: "Owner access required" }, 403, origin);
  const rawOffset = url.searchParams.get("offset") || "0";
  if (!/^\d{1,7}$/.test(rawOffset) || Number(rawOffset) > 1000000) return jsonReply({ error: "Invalid offset" }, 400, origin);
  const offset = Number(rawOffset);
  const query = "/rest/v1/atlas_reports?select=id,created_at,category,page,details,photo_path&order=created_at.desc,id.desc&offset=" + offset + "&limit=100";
  const resp = await fetch(PROJECT + query, { headers: { "apikey": SECRET, "authorization": "Bearer " + SECRET, "prefer": "count=exact" } });
  if (!resp.ok) throw new Error("Report retrieval failed: " + resp.status);
  const records = await resp.json();
  if (!Array.isArray(records)) throw new Error("Invalid report response");
  const match = /\/(\d+)$/.exec(resp.headers.get("content-range") || "");
  const photos = await signReportPhotos(records).catch(error => {
    console.error("Pokémon Atlas feedback:", error.message);
    return new Map();
  });
  const reports = records.map(({photo_path, ...report}) => photo_path
    ? {...report, photo_url: photos.get(photo_path) || null}
    : report);
  return jsonReply({ reports, total: match ? Number(match[1]) : null, offset }, 200, origin);
}

async function main(req) {
  const originHeader = req.headers.get("origin");
  const contentType = req.headers.get("content-type") || "";
  const isPhoto = /^multipart\/form-data\s*;/i.test(contentType);
  const githubPhoto = originHeader === GITHUB &&
    (req.method === "OPTIONS" || (req.method === "POST" && isPhoto));
  const responseOrigin = githubPhoto ? GITHUB : originHeader === SELF ? SELF : SITE;
  if (originHeader && originHeader !== SITE && originHeader !== SELF && !githubPhoto) {
    return jsonReply({ error: "Origin not allowed" }, 403);
  }
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "access-control-allow-origin": responseOrigin, "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type, authorization, apikey, x-client-info", "vary": "Origin", "cache-control": "no-store" } });
  }
  const url = new URL(req.url);
  try {
    const view = url.searchParams.get("view");
    if (req.method === "GET" && view === "admin") return htmlReply(ADMIN_HTML, true);
    if (req.method === "GET" && view === "feedback") return htmlReply(FORM_HTML);
    if (req.method === "GET" && view === "admin_reports") return await adminReports(req, url, responseOrigin);
    if (req.method !== "POST") return jsonReply({ error: "Method not allowed" }, 405, responseOrigin);
    if (isPhoto) {
      if (!originHeader) return jsonReply({error: "Origin not allowed"}, 403, responseOrigin);
      return await savePhotoReport(req, contentType, responseOrigin);
    }
    if (!contentType.toLowerCase().startsWith("application/json")) return jsonReply({ error: "Expected JSON" }, 415, responseOrigin);
    if (Number(req.headers.get("content-length") || 0) > 4000) return jsonReply({ error: "Message too large" }, 413, responseOrigin);
    const raw = await req.text();
    if (raw.length > 4000) return jsonReply({ error: "Message too large" }, 413, responseOrigin);
    let input;
    try { input = JSON.parse(raw); } catch { return jsonReply({ error: "Invalid feedback data" }, 400, responseOrigin); }
    if (!validReport(input)) {
      return jsonReply({ error: "Check the page, category and message (10–1500 characters)." }, 400, responseOrigin);
    }
    const data = { page: input.page, category: input.category, details: input.details.trim(), email_status: "stored_directly" };
    const saved = await fetch(PROJECT + "/rest/v1/atlas_reports", {
      method: "POST", headers: { "apikey": SECRET, "authorization": "Bearer " + SECRET, "content-type": "application/json", "prefer": "return=representation" }, body: JSON.stringify(data)
    });
    if (!saved.ok) throw new Error("Unable to store report: " + saved.status);
    const rows = await saved.json();
    if (!Array.isArray(rows) || !rows.length || !Number.isSafeInteger(rows[0].id)) throw new Error("Database insert not confirmed");
    return jsonReply({ saved: true, message: "Thank you! Your feedback has been saved." }, 201, responseOrigin);
  } catch (error) {
    console.error("Pokémon Atlas feedback:", error instanceof Error ? error.message : String(error));
    return jsonReply({ error: "Feedback service unavailable. Please try again." }, 500, responseOrigin);
  }
}

Deno.serve(main);
