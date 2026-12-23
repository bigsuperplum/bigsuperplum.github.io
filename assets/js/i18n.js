/*
 * Bilingual (English / Simplified Chinese) switcher for Academic Pages.
 * - Adds a persistent EN / 中 toggle next to the theme toggle in the masthead.
 * - Translates UI labels, headings, CV items, and main body paragraphs without
 *   reloading the page (original text/HTML is cached so switching back is lossless).
 * - Remembers the choice in localStorage, supports ?lang=zh / ?lang=en, and
 *   defaults to the browser language on first visit.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "site-lang";
  var SUPPORTED = { en: true, zh: true };

  /* ------------------------------------------------------------------------
   * 1. Short exact-match strings (navigation, headings, labels, CV bullets)
   * --------------------------------------------------------------------- */
  var SHORT_DICT = {
    /* Navigation & page titles */
    "Publications": "论文发表",
    "Talks": "学术报告",
    "Talks and presentations": "学术报告与演讲",
    "Teaching": "教学经历",
    "Portfolio": "项目作品",
    "Blog Posts": "博客文章",
    "Blog posts": "博客文章",
    "CV": "个人简历",
    "Guide": "使用指南",
    "Markdown": "Markdown 指南",
    "Books": "著作",
    "Journal Articles": "期刊论文",
    "Conference Papers": "会议论文",
    "Academic Pages is a ready-to-fork GitHub Pages template for academic personal websites": "Academic Pages —— 开箱即用的学术个人主页模板",

    /* Home page headings */
    "A data-driven personal website": "数据驱动的个人网站",
    "Getting started": "快速上手",
    "Site-wide configuration": "站点全局配置",
    "Create content & metadata": "创建内容与元数据",
    "Markdown generator": "Markdown 生成器",
    "How to edit your site’s GitHub repository": "如何编辑你网站的 GitHub 仓库",
    "For more info": "更多信息",
    "Home": "首页",

    /* CV headings and sample entries */
    "Education": "教育背景",
    "Work experience": "工作经历",
    "Skills": "专业技能",
    "Service and leadership": "学术服务与领导力",
    "Ph.D in Version Control Theory, GitHub University, 2018 (expected)": "版本控制理论博士，GitHub 大学，2018（预计毕业）",
    "M.S. in Jekyll, GitHub University, 2014": "Jekyll 硕士，GitHub 大学，2014",
    "B.S. in GitHub, GitHub University, 2012": "GitHub 学士，GitHub 大学，2012",
    "Spring 2024: Academic Pages Collaborator": "2024 年春季：Academic Pages 协作开发者",
    "GitHub University": "GitHub 大学",
    "Duties includes: Updates and improvements to template": "职责：更新与改进模板",
    "Supervisor: The Users": "主管：用户们",
    "Fall 2015: Research Assistant": "2015 年秋季：研究助理",
    "Duties included: Merging pull requests": "职责：合并 Pull Request",
    "Supervisor: Professor Hub": "导师：Hub 教授",
    "Summer 2015: Research Assistant": "2015 年夏季：研究助理",
    "Duties included: Tagging issues": "职责：为 Issue 打标签",
    "Supervisor: Professor Git": "导师：Git 教授",
    "Skill 1": "技能 1",
    "Skill 2": "技能 2",
    "Sub-skill 2.1": "子技能 2.1",
    "Sub-skill 2.2": "子技能 2.2",
    "Sub-skill 2.3": "子技能 2.3",
    "Skill 3": "技能 3",
    "Currently signed in to 43 different slack teams": "目前同时加入了 43 个 Slack 团队",

    /* Author sidebar & footer */
    "Short biography for the left-hand sidebar": "左侧栏个人简介",
    "Follow": "关注",
    "Follow:": "关注：",
    "Earth": "地球",
    "Red Brick University": "红砖大学",
    "Website": "个人网站",
    "Email": "电子邮箱",
    "Feed": "订阅",
    "Powered by": "技术支持",
    "a fork of": "衍生自",
    "Site last updated": "网站最近更新于",
    "Sitemap": "网站地图",

    /* General UI labels (aligned with _data/ui-text.yml) */
    "On This Page": "本页内容",
    "Previous": "上一页",
    "Next": "下一页",
    "Learn More": "了解更多",
    "You May Also Enjoy": "你可能还喜欢",
    "Share on": "分享到",
    "Tags:": "标签：",
    "Categories:": "分类：",
    "Published:": "发布时间：",
    "Comments": "评论",
    "Leave a Comment": "发表评论",
    "Recent Posts": "最新文章",
    "less than": "少于",
    "minute read": "分钟阅读",
    "Loading...": "加载中..."
  };

  /* ------------------------------------------------------------------------
   * 2. Block-level translations (paragraphs containing links).
   *    Keys are whitespace-normalized textContent. `{0}`, `{1}`... are replaced
   *    with the hrefs of links found in the original element, in order.
   * --------------------------------------------------------------------- */
  var BLOCK_DICT = {
    "This is the front page of a website that is powered by the Academic Pages template and hosted on GitHub pages. GitHub pages is a free service in which websites are built and hosted from code and data stored in a GitHub repository, automatically updating when a new commit is made to the repository. This template was forked from the Minimal Mistakes Jekyll Theme created by Michael Rose, and then extended to support the kinds of content that academics have: publications, talks, teaching, a portfolio, blog posts, and a dynamically-generated CV. Incidentally, these same features make it a great template for anyone that needs to show off a professional template!":
      "这是一个由 <a href=\"{0}\">Academic Pages 模板</a> 驱动、托管在 GitHub Pages 上的网站。GitHub Pages 是一项免费服务：网站代码和数据存放在 GitHub 仓库中，每次提交更新，GitHub 的服务器都会自动重新生成静态页面。该模板衍生自 Michael Rose 创建的 <a href=\"{1}\">Minimal Mistakes Jekyll 主题</a>，并针对学术需求进行了扩展，支持论文发表、学术报告、教学经历、个人作品、博客文章和自动生成个人简历（CV）。当然，这些特性也非常适合用来搭建任何专业展示网站！",

    "You can fork this template right now, modify the configuration and Markdown files, add your own PDFs and other content, and have your own site for free, with no ads!":
      "你现在就可以 <a href=\"{0}\">Fork 这个模板</a>，修改配置和 Markdown 文件，上传自己的 PDF 等文件，免费搭建一个无广告的个人网站！",

    "Like many other Jekyll-based GitHub Pages templates, Academic Pages makes you separate the website’s content from its form. The content & metadata of your website are in structured Markdown files, while various other files constitute the theme, specifying how to transform that content & metadata into HTML pages. You keep these various Markdown (.md), YAML (.yml), HTML, and CSS files in a public GitHub repository. Each time you commit and push an update to the repository, the GitHub pages service creates static HTML pages based on these files, which are hosted on GitHub’s servers free of charge.":
      "与许多基于 Jekyll 的 GitHub Pages 模板一样，Academic Pages 将「内容」与「样式」分离。网站的内容与元数据保存在结构化的 Markdown 文件中，而主题文件负责把这些 Markdown (.md)、YAML (.yml)、HTML 和 CSS 文件渲染成 HTML 页面。你把这些文件保存在公开的 GitHub 仓库里，每次 commit 并 push 更新，GitHub Pages 就会在 GitHub 服务器上免费生成静态 HTML 页面。",

    "Many of the features of dynamic content management systems (like Wordpress) can be achieved in this fashion, using a fraction of the computational resources and with far less vulnerability to hacking and DDoSing. You can also modify the theme to your heart’s content without touching the content of your site. If you get to a point where you’ve broken something in Jekyll/HTML/CSS beyond repair, your Markdown files describing your talks, publications, etc. are safe. You can rollback the changes or even delete the repository and start over - just be sure to save the Markdown files! You can also write scripts that process the structured data on the site, such as this one that analyzes metadata in pages about talks to display a map of every location you’ve given a talk.":
      "以极低的计算资源消耗、远低于黑客入侵和 DDoS 攻击的风险，就能实现 WordPress 等动态内容管理系统的大部分功能。你也可以尽情修改主题外观而不必触碰内容文件。如果有一天把 Jekyll/HTML/CSS 改到无法修复的地步，记录着你演讲、论文等内容的 Markdown 文件依然安然无恙——你可以回滚修改，甚至删掉仓库重来，只要保存好 Markdown 文件即可！此外，你还可以编写脚本处理站点上的结构化数据，例如<a href=\"{0}\">这个脚本</a>会分析演讲页面的元数据，并在地图上标注你进行过的<a href=\"{1}\">每一个演讲地点</a>。",

    "For those users that need more advanced functionality, the template also supports the following popular tools:":
      "对于需要进阶功能的用户，模板还支持以下常用工具：",

    "The main configuration file for the site is in the base directory in _config.yml, which defines the content in the sidebars and other site-wide features. You will need to replace the default variables with ones about yourself and your site’s github repository. The configuration file for the top menu is in _data/navigation.yml. For example, if you don’t have a portfolio or blog posts, you can remove those items from that navigation.yml file to remove them from the header.":
      "网站的全局配置文件位于根目录的 <a href=\"{0}\">_config.yml</a>，它定义了侧栏内容和其他全局特性。你需要把其中的默认变量替换成你自己的信息和你网站 GitHub 仓库的信息。顶部菜单的配置文件位于 <a href=\"{1}\">_data/navigation.yml</a>。例如，如果你没有作品或博客文章，可以从 navigation.yml 中删掉对应项，使其不显示在页眉中。",

    "For site content, there is one Markdown file for each type of content, which are stored in directories like _publications, _talks, _posts, _teaching, or _pages. For example, each talk is a Markdown file in the _talks directory. At the top of each Markdown file is structured data in YAML about the talk, which the theme will parse to do lots of cool stuff. The same structured data about a talk is used to generate the list of talks on the Talks page, each individual page for specific talks, the talks section for the CV page, and the map of places you’ve given a talk (if you run this python file or Jupyter notebook, which creates the HTML for the map based on the contents of the _talks directory).":
      "每类内容对应一个 Markdown 文件，存放在 _publications、_talks、_posts、_teaching 或 _pages 等目录中。例如每场演讲对应 <a href=\"{0}\">_talks 目录</a> 下的一个 Markdown 文件。每个文件顶部的 YAML front matter 保存着结构化元数据，主题会解析这些数据来实现丰富的功能。同一篇演讲的元数据会同时用于：生成<a href=\"{1}\">演讲列表页</a>、每场演讲的独立详情页、<a href=\"{2}\">CV 页</a> 中的演讲板块，以及演讲地点地图（运行 <a href=\"{3}\">Python 脚本</a> 或 <a href=\"{4}\">Jupyter notebook</a> 即可根据 _talks 目录内容生成地图 HTML）。",

    "The repository includes a set of Jupyter notebooks that converts a CSV containing structured data about talks or presentations into individual Markdown files that will be properly formatted for the Academic Pages template. The sample CSVs in that directory are the ones I used to create my own personal website at stuartgeiger.com. My usual workflow is that I keep a spreadsheet of my publications and talks, then run the code in these notebooks to generate the Markdown files, then commit and push them to the GitHub repository.":
      "仓库自带一组 <a href=\"{0}\">Jupyter notebooks</a>，可以把包含演讲元数据的 CSV 表格批量转换成符合 Academic Pages 格式的 Markdown 文件。目录里的示例 CSV 正是作者当年搭建个人网站 stuartgeiger.com 时使用的数据。我的常用工作流是：在电子表格里维护论文和演讲清单，然后运行这些 notebook 生成 Markdown 文件，最后提交并推送到 GitHub 仓库。",

    "Many people use a git client to create files on their local computer and then push them to GitHub’s servers. If you are not familiar with git, you can directly edit these configuration and Markdown files directly in the github.com interface. Navigate to a file (like this one and click the pencil icon in the top right of the content preview (to the right of the “Raw | Blame | History” buttons). You can delete a file by clicking the trashcan icon to the right of the pencil icon. You can also create new files or upload files by navigating to a directory and clicking the “Create new file” or “Upload files” buttons.":
      "很多人使用 Git 客户端在本地修改文件后推送到 GitHub 服务器。如果你不熟悉 Git，也可以直接在 github.com 网页界面上编辑这些配置和 Markdown 文件：进入某个文件（例如<a href=\"{0}\">这个文件</a>），点击内容预览右上角的铅笔图标（在 “Raw | Blame | History” 按钮右侧）即可编辑。点击铅笔图标右侧的垃圾桶图标可以删除文件；通过目录页面的 “Create new file” 或 “Upload files” 按钮则可以新建或上传文件。",

    "More info about configuring Academic Pages can be found in the guide, the growing wiki, and you can always ask a question on GitHub. The guides for the Minimal Mistakes theme (which this theme was forked from) might also be helpful.":
      "关于配置 Academic Pages 的更多信息，可以查阅<a href=\"{0}\">官方指南</a>、不断完善的 <a href=\"{1}\">Wiki</a>，或者随时<a href=\"{2}\">在 GitHub 上提问</a>。本主题衍生自 Minimal Mistakes 主题，其<a href=\"{3}\">官方指南</a>也很有参考价值。",

    "You can also find my articles on my Google Scholar profile.":
      "你还可以在 <a href=\"{0}\">我的 Google Scholar 个人主页</a> 上找到我的文章。",

    "See a map of all the places I've given a talk!":
      "查看我去过<a href=\"{0}\">所有演讲地点的地图</a>！"
  };

  /* ---------- Runtime state ---------- */
  var textOrig = new WeakMap();   // textNode -> original nodeValue
  var blockOrig = new WeakMap();  // element  -> original innerHTML
  var trackedTexts = [];
  var trackedBlocks = [];
  var currentLang = null;
  var origDocTitle = document.title;

  function normalize(str) {
    return str.replace(/\s+/g, " ").trim();
  }

  function getInitialLang() {
    var params = new URLSearchParams(window.location.search);
    var fromUrl = params.get("lang");
    if (fromUrl && SUPPORTED[fromUrl]) {
      try { localStorage.setItem(STORAGE_KEY, fromUrl); } catch (e) {}
      return fromUrl;
    }
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED[saved]) { return saved; }
    } catch (e) {}
    var navLang = (navigator.language || navigator.userLanguage || "en").toLowerCase();
    return navLang.indexOf("zh") === 0 ? "zh" : "en";
  }

  function shouldSkipElement(el) {
    var tag = el.tagName;
    return tag === "SCRIPT" || tag === "STYLE" || tag === "CODE" || tag === "PRE" || tag === "TEXTAREA";
  }

  function injectStyles() {
    var style = document.createElement("style");
    style.id = "i18n-switch-styles";
    style.textContent =
      ".greedy-nav .visible-links #lang-switch > button.lang-switch-btn {" +
      "  display: inline-flex; align-items: center; gap: 3px;" +
      "  margin: 0 0.8rem; padding: 2px 6px;" +
      "  border: 1px solid var(--global-border-color); border-radius: 999px;" +
      "  background: var(--global-bg-color); color: var(--global-masthead-link-color);" +
      "  font: inherit; font-size: 0.78rem; line-height: 1.5; cursor: pointer;" +
      "}" +
      ".greedy-nav .visible-links #lang-switch > button.lang-switch-btn:hover {" +
      "  border-color: var(--global-text-color);" +
      "}" +
      ".greedy-nav .visible-links #lang-switch > button.lang-switch-btn:before {" +
      "  display: none !important;" +
      "}" +
      ".lang-switch-btn .lang-opt { padding: 0 5px; border-radius: 999px; }" +
      ".lang-switch-btn .lang-opt.active {" +
      "  background: var(--global-text-color); color: var(--global-bg-color); font-weight: 700;" +
      "}" +
      ".lang-switch-btn .lang-sep { opacity: 0.5; }";
    document.head.appendChild(style);
  }

  function injectButton() {
    if (document.getElementById("lang-switch")) { return; }
    var themeToggle = document.getElementById("theme-toggle");
    var ul = document.querySelector(".greedy-nav .visible-links");
    if (!ul) { return; }

    var li = document.createElement("li");
    li.id = "lang-switch";
    li.className = "masthead__menu-item persist tail";
    li.innerHTML =
      '<button type="button" class="lang-switch-btn" aria-label="Switch language / 切换语言" title="Switch language / 切换语言">' +
      '<span class="lang-opt lang-en">EN</span><span class="lang-sep">/</span><span class="lang-opt lang-zh">中</span>' +
      '</button>';

    if (themeToggle && themeToggle.parentNode === ul) {
      ul.insertBefore(li, themeToggle);
    } else {
      ul.appendChild(li);
    }
    li.querySelector("button").addEventListener("click", function () {
      applyLanguage(currentLang === "zh" ? "en" : "zh");
    });
  }

  function updateButtonState() {
    var btn = document.querySelector("#lang-switch button");
    if (!btn) { return; }
    var en = btn.querySelector(".lang-en");
    var zh = btn.querySelector(".lang-zh");
    en.classList.toggle("active", currentLang === "en");
    zh.classList.toggle("active", currentLang === "zh");
  }

  /* Translate short text nodes (preserving leading/trailing whitespace). */
  function translateShortTexts(root, toZh) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var parent = node.parentElement;
        if (!parent || shouldSkipElement(parent)) { return NodeFilter.FILTER_REJECT; }
        if (node.closest && node.closest("#lang-switch")) { return NodeFilter.FILTER_REJECT; }
        return node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) { nodes.push(walker.currentNode); }

    nodes.forEach(function (node) {
      var raw = node.nodeValue;
      var key = normalize(raw);
      if (toZh) {
        var zh = SHORT_DICT[key];
        if (zh) {
          var m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
          node.nodeValue = m[1] + zh + m[3];
          if (!textOrig.has(node)) {
            textOrig.set(node, raw);
            trackedTexts.push(node);
          }
        }
      }
    });
  }

  function translateBlocks(root, toZh) {
    if (!toZh) { return; }
    var blocks = root.querySelectorAll("p, div.wordwrap, h1, h2, h3");
    Array.prototype.forEach.call(blocks, function (el) {
      if (el.closest("#lang-switch")) { return; }
      var key = normalize(el.textContent);
      if (!BLOCK_DICT[key]) { return; }

      // Collect original link hrefs for {0}, {1}... placeholders.
      var hrefs = [];
      el.querySelectorAll("a[href]").forEach(function (a) { hrefs.push(a.getAttribute("href")); });

      var html = BLOCK_DICT[key].replace(/\{(\d+)\}/g, function (match, idx) {
        return hrefs[parseInt(idx, 10)] || match;
      });

      if (!blockOrig.has(el)) {
        blockOrig.set(el, el.innerHTML);
        trackedBlocks.push(el);
      }
      el.innerHTML = html;
    });
  }

  function translatePatternTexts(root, toZh) {
    if (!toZh) { return; }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var parent = node.parentElement;
        if (!parent || shouldSkipElement(parent)) { return NodeFilter.FILTER_REJECT; }
        return node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) { nodes.push(walker.currentNode); }
    var rules = [
      [/^Published in /, "发表于 "],
      [/\bSite last updated\s*/, "网站最近更新于 "],
      [/Powered by\s*/, "技术支持："],
      [/\ba fork of\s*/, "衍生自 "]
    ];
    nodes.forEach(function (node) {
      var val = node.nodeValue;
      var next = val;
      rules.forEach(function (pair) { next = next.replace(pair[0], pair[1]); });
      if (next !== val && !textOrig.has(node)) {
        textOrig.set(node, val);
        trackedTexts.push(node);
        node.nodeValue = next;
      }
    });
  }

  function computeZhDocTitle() {
    var titleEl = document.querySelector("h1.page__title");
    if (!titleEl) { return origDocTitle; }
    var enTitle = normalize(titleEl.textContent);
    var zhTitle = SHORT_DICT[enTitle] || enTitle;
    if (origDocTitle.indexOf(enTitle) !== -1) {
      return origDocTitle.replace(enTitle, zhTitle);
    }
    return origDocTitle;
  }

  function applyLanguage(lang) {
    if (!SUPPORTED[lang]) { lang = "en"; }
    currentLang = lang;

    var zhDocTitle = lang === "zh" ? computeZhDocTitle() : origDocTitle;

    var mainRoot = document.querySelector("#main") || document.body;
    var roots = [document.querySelector(".masthead") || document.body, mainRoot, document.querySelector(".page__footer") || document.body];

    if (lang === "zh") {
      roots.forEach(function (r) {
        if (!r) { return; }
        translateBlocks(r, true);
        translateShortTexts(r, true);
        translatePatternTexts(r, true);
      });
      document.title = zhDocTitle;
      document.documentElement.setAttribute("lang", "zh-CN");
    } else {
      // Restore originals in reverse order (inner blocks first, then parents if any).
      for (var i = trackedTexts.length - 1; i >= 0; i--) {
        var tNode = trackedTexts[i];
        tNode.nodeValue = textOrig.get(tNode);
      }
      textOrig = new WeakMap();
      trackedTexts = [];

      for (var j = trackedBlocks.length - 1; j >= 0; j--) {
        var bEl = trackedBlocks[j];
        bEl.innerHTML = blockOrig.get(bEl);
      }
      blockOrig = new WeakMap();
      trackedBlocks = [];

      document.title = origDocTitle;
      document.documentElement.setAttribute("lang", "en");
    }

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    updateButtonState();

    // Ask greedy-nav to re-measure navigation item widths.
    window.dispatchEvent(new Event("resize"));
  }

  function init() {
    injectStyles();
    injectButton();
    applyLanguage(getInitialLang());

    // Sync language choice across tabs.
    window.addEventListener("storage", function (e) {
      if (e.key === STORAGE_KEY && e.newValue && SUPPORTED[e.newValue] && e.newValue !== currentLang) {
        applyLanguage(e.newValue);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
