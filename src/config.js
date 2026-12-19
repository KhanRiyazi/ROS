const K = 'edp_cfg'
export const DEFAULTS = {
  name: 'Rizwan Ali', photo: 'me.png', email: 'rizwanrka826@gmail.com', resume: '',
  bio: 'STEM + AI Trainer in India who teaches students and teachers Python, data science and AI. I turn my skills, proof and testimonials into a business.', tagline: 'STEM + AI Trainer | Data Science Educator | Founder, Da Vinci Resolution',
  site: 'https://khanriyazi.in', github: 'KhanRiyazi', kaggle: '', huggingface: '',
  youtube_handle: 'ThisOne-007', youtube_channel_id: '', youtube_videos: '',
  linkedin: 'rizwan-ali-389660156', twitter: '', facebook: '', kaggle_datasets: '',
}
export const loadCfg = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(K)) } } catch { return DEFAULTS } }
export const saveCfg = c => localStorage.setItem(K, JSON.stringify(c))
