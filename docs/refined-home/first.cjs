const fs = require("node:fs");
module.exports = function firstVersion() {
  // The last Schedule study contains the four selected pages and all three calendar layouts.
  let page = fs
    .readFileSync("workspace.html", "utf8")
    .replaceAll("\r", "")
    .replace(/{{([a-z0-9.-]+)}}/g, (_, file) => fs.readFileSync("assets/" + file).toString("base64"));
  function edit(before, after) {
    if (!page.includes(before)) throw Error("Source changed: " + before);
    page = page.replace(before, () => after);
  }
  edit(
    "const pages=['Home'",
    "let routeHash='#pulse/home'; const pages=['Home'",
  );
  edit("if(!location.hash)history.replaceState(null,'',url(0,4))", "");
  edit("history.pushState(null,'',url(n,0))", "routeHash=url(n,0)");
  edit("if(location.hash!==h)history.pushState(null,'',h)", "routeHash=h");
  page = page.replaceAll("location.hash", "routeHash");
  edit("const modeS='Anchor'", "const modeS='VISTA_SCHEDULE'");
  edit(
    "window.onhashchange=route;route()",
    fs.readFileSync("workspace.js", "utf8") + "\nroute()",
  );
  edit(
    "s.lookT[w]=a.look;s.focusT=w",
    "s.lookT[w]=a.look;parent.postMessage({kind:'member',index:w,name:a.name,role:a.role,portrait:a.look},'*');s.focusT=w",
  );
  edit(
    "document.body.className='a v'",
    "parent.postMessage({kind:'section',name:pages[page],approved:s.accepted[0],jobs:Object.values(s.jobs).map(job=>({j:job.j,w:job.w,step:job.step,title:job.q,paused:!!job.status}))},'*');document.body.className='a v'",
  );
  edit(
    "'<h3>Project tasks</h3>'+work+",
    "'<h3>Project tasks</h3>'+work+quickWork(j)+",
  );
  edit(
    "s.draft=attach?'':examples[j];go(0);focusDraft()",
    "parent.postMessage({kind:'compose',j,w,attach,prompt:attach?'':examples[j]},'*')",
  );
  edit(
    "<body>",
    `<style>
    body header{height:49px!important;min-height:0!important;display:flex!important;align-items:center!important;justify-content:space-between!important;margin:0 auto!important;padding:0!important}
    header .logo,header nav>button:not(.pulse){display:none!important}
    header nav{position:relative!important;inset:auto!important;transform:none!important;width:auto!important;height:auto!important;padding:3px 7px!important;border-radius:18px!important}
    header nav:before,header nav:after{display:none!important}
    header nav .pulse{margin:0!important;border:none!important;padding:6px 11px!important;display:flex!important}
    header nav #updates{left:0;right:auto;transform:none;max-width:88vw}
    header .tools{position:static!important;display:flex!important}
    body main{padding-bottom:40px}
    @media(max-width:500px){header nav .pulse{font-size:11px!important}header nav .pulse svg{display:none}header .tools{gap:3px!important}}
  </style><body>`,
  );
  return Buffer.from(page).toString("base64");
};
