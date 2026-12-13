// The hero film: the poster stands in until it's played, so the page loads no video.
document.querySelectorAll('[data-film]').forEach((poster) => {
  poster.querySelector('.play').addEventListener('click', () => {
    const video = document.createElement('video');
    video.controls = true; video.playsInline = true; video.autoplay = true;
    video.src = 'orris-film.mp4?v=13';
    poster.replaceChildren(video);
    video.focus();
  });
});
