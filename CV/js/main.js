document.addEventListener('DOMContentLoaded', () => {

  /* ========== 1. 通用:子 div 依序浮現(.reveal-group) ========== */
  const groups = document.querySelectorAll('.reveal-group');

  const groupObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const items = entry.target.querySelectorAll(':scope > div');
      items.forEach((item, i) => {
        setTimeout(() => item.classList.add('show'), i * 200);
      });

      groupObserver.unobserve(entry.target);
    });
  }, { threshold: 0.3 });

  groups.forEach(group => groupObserver.observe(group));


  /* ========== 2. 工作經驗:time 滑入 + li 依序淡入(.job) ========== */
  const jobs = document.querySelectorAll('.job');

  // 設定每個 li 的延遲(time 先出現,li 接著依序)
  jobs.forEach(job => {
    job.querySelectorAll('li').forEach((li, i) => {
      li.style.transitionDelay = (0.3 + i * 0.4) + 's';
    });
  });

  const jobObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('show');
      jobObserver.unobserve(entry.target);
    });
  }, { threshold: 0.2 });

  jobs.forEach(job => jobObserver.observe(job));

});