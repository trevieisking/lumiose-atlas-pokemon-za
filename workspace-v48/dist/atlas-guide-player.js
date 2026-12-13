(() => {
  for (const container of document.querySelectorAll('[data-atlas-video-id]')) {
    const id = container.dataset.atlasVideoId;
    const title = container.dataset.atlasVideoTitle;
    const button = container.querySelector('.video-launch');
    const stage = container.querySelector('.video-player');
    if (!button || !stage || !title || !/^[A-Za-z0-9_-]{11}$/.test(id ?? '')) continue;

    button.hidden = false;
    button.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1';
      frame.title = title;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      stage.replaceChildren(frame);
      button.hidden = true;
      frame.focus();
    }, {once:true});
  }
})();
