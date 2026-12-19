/* ANDRA-AM — pengaturan utama. Ubah di sini, tidak perlu menyentuh app.js */
window.ANDRA = {
  owner: { name: 'Andra' },
  socials: [
    { name: 'Instagram', handle: '@lovpyi', url: 'https://instagram.com/lovpyi', icon: 'ig' },
    { name: 'TikTok', handle: '@qpirf', url: 'https://tiktok.com/@qpirf', icon: 'tt' }
  ],
  premium: {
    send: 'https://api.qsr.web.id/alight/send',
    verify: 'https://api.qsr.web.id/alight/verify',
    apikey: 'qsr',
    timeout: 30000,
    cooldown: 30
  },
  finder: {
    video: 'https://www.tikwm.com/api/?url=',
    preset: 'https://api.nexadev.my.id/api/ampreset?url=',
    proxy: 'https://api.allorigins.win/raw?url='
  }
};
