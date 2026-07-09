// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
// Local fake API using in-memory data to simulate backend endpoints
// "lokalni face date fayllarni ichida qilib ket" as requested

const wait = (ms = 400) => new Promise((res) => setTimeout(res, ms));

// Sample seed data
let users = [
    { id: 'u1', email: 'demo@ziyoflix.com', password: 'demo123', name: 'Demo User', role: 'student', avatar: null },
];

export const categories = [
    { id: 'c1', name: 'Programming', cover: 'https://i.pinimg.com/originals/81/17/8b/81178b47a8598f0c81c4799f2cdd4057.gif' },
    { id: 'c2', name: 'Math', cover: 'https://i.makeagif.com/media/2-17-2022/sKDZrE.gif' },
    { id: 'c3', name: 'designer', cover: 'https://pixel77.com/wp-content/uploads/2016/05/graphic-design-gifs-2-1.gif' },
];

export const movieCategories = [
    { id: 'mc_all', name: 'Barchasi', desc: 'Barcha kategoriyalar', cover: 'https://lefilms394.wordpress.com/wp-content/uploads/2015/08/cc059-old-and-new-movies1.jpg', banner: 'https://lefilms394.wordpress.com/wp-content/uploads/2015/08/cc059-old-and-new-movies1.jpg' },
    { id: 'mc_islam', name: 'Islomiy', desc: 'Islomiy mavzudagi film va seriallar', cover: 'https://i.pinimg.com/236x/4c/2e/a8/4c2ea854e4b0bfe306ac138177f283bc.jpg', banner: 'https://i.pinimg.com/736x/2f/bd/1b/2fbd1b18771915bcb2fd805207f41203.jpg' },
    { id: 'mc_animation', name: 'Multfilm', desc: 'Bolalar va kattalar uchun animatsion asarlar', cover: 'https://sun1-56.userapi.com/s/v1/ig2/Dxoae0tBgefEH_I2Tw0-RtHMWKJZ0RdOjj3LCUPyotijgWtkcX2jzgIEtI0p0oRt9lsbpRXs0U7P6HeBa962O5Ka.jpg?quality=95&crop=247,1,819,819&as=32x32,48x48,72x72,108x108,160x160,240x240,360x360,480x480,540x540,640x640,720x720&ava=1&cs=200x200', banner: 'https://i.pinimg.com/736x/65/1e/f3/651ef374155535824dfec3ed5e0b1808.jpg' },
    { id: 'mc_horror', name: 'Qo‘rqinchli', desc: 'Qo‘rqinchli syujetli film va seriallar', cover: 'https://files.itv.uz/uploads/content/poster/2024/09/04//ceb342943e50e486b7bdb31c5f4057b5-q-700x1002.jpeg', banner: 'https://i.pinimg.com/1200x/a4/88/2e/a4882e18f382a1df57d168b56cd712c7.jpg' },
];

export const movies = [
    // Islomiy: 2 movie, 2 serial
    { id: 101, title: 'Imon yo‘li', slug: 'imon-yoli', poster: 'https://i.ytimg.com/vi/ayhqDTYS_AY/maxresdefault.jpg?sqp=-oaymwEnCIAKENAF8quKqQMb8AEB-AH-CYAC0AWKAg0IABABGIwBIFAoFTAP&rs=AOn4CLAKQ2dVqqsaBad9AbPEVqY7XgRzEQ', release_date: '2018-05-10', duration: 110, type: 'movie', rating: 7.8, categoryId: 'mc_islam' },
    { id: 102, title: 'Sahobalar', slug: 'sahobalar', poster: 'https://i.pinimg.com/1200x/12/33/83/123383d41b1194b4ae71de2dd375b573.jpg', release_date: '2020-01-01', duration: 45, type: 'serial', rating: 8.3, categoryId: 'mc_islam' },
    { id: 103, title: 'Yusuf a.s.', slug: 'yusuf-as', poster: 'https://i.ytimg.com/vi/VktfbG3PwJQ/hqdefault.jpg', release_date: '2019-03-21', duration: 100, type: 'serial', rating: 7.4, categoryId: 'mc_islam' },
    { id: 104, title: 'Qalb nidosi', slug: 'qalb-nidosi', poster: 'https://i.pinimg.com/736x/85/24/62/8524628b83738624bd28f878cf5ab517.jpg', release_date: '2019-03-21', duration: 100, type: 'movie', rating: 7.4, categoryId: 'mc_islam' },
    { id: 105, title: 'Tarix sahifalari', slug: 'tarix-sahifalari', poster: 'https://i.pinimg.com/1200x/95/e9/ce/95e9ceb3ce6bd794dbc344fe646a0fc3.jpg', release_date: '2021-10-10', duration: 50, type: 'serial', rating: 8.0, categoryId: 'mc_islam' },

    // Multfilm: 2 movie, 2 serial
    { id: 201, title: 'Robotlar shahri', slug: 'robotlar-shahri', poster: 'https://i.pinimg.com/1200x/fb/22/42/fb2242804d33b177b55f807d74f19ed0.jpg', release_date: '2022-06-01', duration: 90, type: 'movie', rating: 7.1, categoryId: 'mc_animation' },
    { id: 202, title: 'Qahramon balliqlar', slug: 'qahramon-balliqlar', poster: 'https://i.pinimg.com/1200x/f6/84/e2/f684e2ffb108ad93ab4e0362d43461ab.jpg', release_date: '2020-12-10', duration: 95, type: 'movie', rating: 7.0, categoryId: 'mc_animation' },
    { id: 203, title: 'SuperKids', slug: 'superkids', poster: 'https://i.pinimg.com/736x/b9/4f/16/b94f160fa3c52f151024cc80e1d7b9b3.jpg', release_date: '2023-03-15', duration: 24, type: 'serial', rating: 7.6, categoryId: 'mc_animation' },
    { id: 204, title: 'To‘rt do‘st', slug: 'tort-dost', poster: 'https://i.pinimg.com/736x/45/86/2c/45862c1a4cf64c62b2c2939d60dbf592.jpg', release_date: '2019-09-05', duration: 22, type: 'serial', rating: 7.2, categoryId: 'mc_animation' },

    // Qo'rqinchli: 2 movie, 2 serial
    { id: 301, title: 'Tungi shovqin', slug: 'tungi-shovqin', poster: 'https://img.teleguide.info/film/45/45368/7.jpg', release_date: '2020-10-30', duration: 110, type: 'movie', rating: 6.8, categoryId: 'mc_horror' },
    { id: 302, title: 'Soya', slug: 'soya', poster: 'https://images.iptv.rt.ru/images/c6uc493ir4sslltv9ffg.jpg', release_date: '2018-05-18', duration: 120, type: 'movie', rating: 7.5, categoryId: 'mc_horror' },
    { id: 303, title: 'Qorong‘u uy', slug: 'qorongu-uy', poster: 'https://i.pinimg.com/736x/9c/df/5f/9cdf5f724c6b3a50df5575d8efd4b6ac.jpg', release_date: '2021-02-14', duration: 50, type: 'serial', rating: 7.3, categoryId: 'mc_horror' },
    { id: 304, title: 'Ko‘chadagi sir', slug: 'kochadagi-sir', poster: 'https://i.pinimg.com/1200x/3b/08/55/3b08557f61f0c7257284eae315d77527.jpg', release_date: '2019-06-01', duration: 48, type: 'serial', rating: 7.0, categoryId: 'mc_horror' },
];

export const reels = [
    { id: 'r1', title: 'JavaScript Tip 1', likes: 12, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
    { id: 'r2', title: 'Design Shortcut', likes: 5, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
];

export const tutorials = [
    {
        id: 't1', title: 'React Native Bootcamp', subject: 'Programming', teacher: 'Alice Johnson', hours: 12, students: 3200, categoryId: 'c1', lessons: [
            { id: 'l1', title: 'Setup', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
            { id: 'l2', title: 'Components', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
        ]
    },
    {
        id: 't2', title: 'Linear Algebra Basics', subject: 'Math', teacher: 'Brian Lee', hours: 9, students: 2100, categoryId: 'c2', lessons: [
            { id: 'l3', title: 'Vectors', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
        ]
    },
    {
        id: 't3', title: 'Design Foundations', subject: 'Design', teacher: 'Clara Kim', hours: 7, students: 1800, categoryId: 'c3', lessons: [
            { id: 'l4', title: 'Color & Typography', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
        ]
    },
];

// Channels for preview and listing
export const channels = [
    { id: 1, title: 'biringchi kanal', slug: 'behruz-dev', description: 'nimadir', avatar: 'http://127.0.0.1:8000/media/channel_avatars/1355035.jpeg', banner: 'http://127.0.0.1:8000/media/channel_avatars/1355035.jpeg', verified: true, created_at: '2025-08-23T08:27:10.189939Z', subscriber_count: 125000, videos: 180, topic: 'Dasturlash' },
    { id: 2, title: 'birinasdgchi kanal', slug: 'behrussz-dev', description: 'nimadir', avatar: 'http://127.0.0.1:8000/media/channel_avatars/1355035.jpeg', banner: 'http://127.0.0.1:8000/media/channel_avatars/1355035.jpeg', verified: false, created_at: '2025-08-23T08:27:10.189939Z', subscriber_count: 98000, videos: 120, topic: 'Dasturlash' },
    { id: 3, title: 'Akmal Usmonov', slug: 'akmal_dev', description: "React, Node.js va web texnologiyalar", avatar: 'https://i.pravatar.cc/150?img=54', banner: 'https://picsum.photos/seed/akmal/900/500', verified: true, created_at: '2024-01-02', subscriber_count: 125000, videos: 180, topic: 'Dasturlash' },
];

// FACE banners (local demo payload)
export const banners = [
    {
        id: 1,
        title: 'Reklama Samsung',
        image: 'https://avatars.mds.yandex.net/i?id=34f9c7efbd1874de769f5e26b05cccb4471332a7-11549747-images-thumbs&n=13',
        image_mobile: 'https://avatars.mds.yandex.net/i?id=34f9c7efbd1874de769f5e26b05cccb4471332a7-11549747-images-thumbs&n=13',
        image_tablet: 'https://avatars.mds.yandex.net/i?id=34f9c7efbd1874de769f5e26b05cccb4471332a7-11549747-images-thumbs&n=13',
        alt_text: 'nimadir',
        position: 'advertisement',
        order: 1,
        start_at: '2025-08-22T13:31:41Z',
        end_at: '2025-08-22T13:32:32Z',
        is_active: true,
        target_url: 'https://dentical.uz/'
    },
    {
        id: 2,
        title: 'Yusuf a.s.',
        image: 'https://images.kinorium.com/movie/shot/732265/w1500_49844761.jpg',
        image_mobile: 'https://images.kinorium.com/movie/shot/732265/w1500_49844761.jpg',
        image_tablet: 'https://images.kinorium.com/movie/shot/732265/w1500_49844761.jpg',
        alt_text: 'tarihiy serial',
        position: 'hero',
        order: 2,
        start_at: '2025-09-16T12:58:51Z',
        end_at: null,
        is_active: true,
        target_url: ''
    }
];

function createToken(user) {
    return `fake-jwt-${user.id}`;
}

export const authApi = {
    async login({ email, password }) {
        await wait();
        const user = users.find((u) => u.email === email && u.password === password);
        if (!user) throw new Error('Invalid credentials');
        return { user: { ...user, password: undefined }, token: createToken(user) };
    },
    async register({ email, password, name }) {
        await wait();
        const exists = users.find((u) => u.email === email);
        if (exists) throw new Error('Email already registered');
        const user = { id: `u${users.length + 1}`, email, password, name, role: 'student', avatar: null };
        users.push(user);
        return { user: { ...user, password: undefined }, token: createToken(user) };
    },
};

export const contentApi = {
    // Movies
    async getMovies({ page = 1, pageSize = 20 } = {}) {
        await wait();
        const start = (page - 1) * pageSize;
        return { items: movies.slice(start, start + pageSize), total: movies.length };
    },
    async getMovieCategories() {
        await wait();
        return movieCategories;
    },
    // Banners
    async getBanners() {
        await wait();
        return banners;
    },
    async getMoviesByCategory(categoryId) {
        await wait();
        return movies.filter((m) => m.categoryId === categoryId);
    },
    // Reels
    async getRandomReels() {
        await wait(250);
        return reels.sort(() => Math.random() - 0.5);
    },
    async toggleLike(reelId) {
        await wait(150);
        const r = reels.find((x) => x.id === reelId);
        if (r) r.likes += 1;
        return r;
    },
    async getReelComments() {
        await wait();
        return [];
    },
    async postReelComment() {
        await wait();
        return { ok: true };
    },
    // Categories
    async getCategories() {
        await wait();
        return categories;
    },
    // Channels
    async getChannels() {
        await wait();
        return channels;
    },
    // Tutorials
    async getTutorials() {
        await wait();
        return tutorials;
    },
    async getTutorialDetail(tutorialId) {
        await wait();
        // Generate a richer structure for demo
        const base = tutorials.find(t => t.id === tutorialId) || tutorials[0];
        const teacher = {
            id: 3,
            name: 'Akmal Usmonov',
            avatar: 'https://i.pravatar.cc/150?img=54',
            about: 'Senior full-stack dev, mobile-developer, darslar muallifi',
            channelId: 3,
        };
        const makeQuestions = () => ([
            { id: 'q1', question: 'JSX nima?', options: ['JavaScript sintaksisi', 'CSS framework', 'HTML template', 'JavaScript kengaytmasi'], correctIndex: 3, explain: 'JSX — JavaScript kengaytmasi bo‘lib, HTML-ga o‘xshash sintaksisda JavaScript ichida UI yozishni beradi.' },
            { id: 'q2', question: 'React qaysi kompaniya tomonidan yaratilgan?', options: ['Google', 'Microsoft', 'Facebook', 'Apple'], correctIndex: 2, explain: 'React — Facebook (Meta) tomonidan yaratilgan va qo‘llab-quvvatlanadi.' },
            { id: 'q3', question: 'React nima?', options: ['JavaScript kutubxonasi', 'CSS framework', 'HTML template', 'Database'], correctIndex: 0, explain: 'React — foydalanuvchi interfeyslarini yaratish uchun JavaScript kutubxonasi.' },
        ]);

        const buildLessons = (monthIdx) => Array.from({ length: 12 }, (_, i) => {
            const n = i + 1;
            return {
                id: `m${monthIdx}-l${n}`,
                title: monthIdx === 1 ? (n === 1 ? 'React nima va nima uchun?' : (n === 2 ? 'JSX sintaksisi' : `Mavzu ${n}`)) : (n === 1 ? 'Hooks chuqur tahlil' : `Advanced mavzu ${n}`),
                duration: 15 + (n % 5) * 3,
                videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
                test: { timeLimitMin: 10, passingScore: 70, questions: makeQuestions() },
                task: { description: 'Vazifa: o‘rgangan mavzudan kichik loyiha yoki kod yozing. Havola yoki faylni yuboring.' },
            };
        });

        const months = [
            { id: 'm1', title: '1-oy: React Asoslari', subtitle: 'React fundamentallari va JSX sintaksisi', progress: 12, lessonsCount: 12, lessons: buildLessons(1) },
            { id: 'm2', title: '2-oy: React Advanced', subtitle: 'useEffect, Context va optimizatsiya', progress: 0, lessonsCount: 12, lessons: buildLessons(2) },
        ];
        const bannerGifBySubject = {
            Programming: 'https://i.pinimg.com/originals/81/17/8b/81178b47a8598f0c81c4799f2cdd4057.gif',
            Math: 'https://i.makeagif.com/media/2-17-2022/sKDZrE.gif',
            Design: 'https://pixel77.com/wp-content/uploads/2016/05/graphic-design-gifs-2-1.gif',
        };
        return {
            id: base.id,
            title: base.title,
            subject: base.subject,
            banner: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?q=80&w=1200',
            gif: bannerGifBySubject[base.subject] || bannerGifBySubject.Programming,
            teacher,
            stats: { percent: 8, watchedCount: 2, totalLessons: 24, avgScore: 100 },
            months,
        };
    },
};
