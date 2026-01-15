const Application = require('./framework');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = 3000;
const app = new Application();

const dbPathMovies = path.join(__dirname, 'movies.json');
const dbPathSessions = path.join(__dirname, 'sessions.json');
const dbPathBookings = path.join(__dirname, 'bookings.json');

const readDb = (dbPath) => {
    try {
        const data = fs.readFileSync(dbPath, 'utf-8');
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
};

const writeDb = (dbPath, data) => {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

app.use((req, res) => {
    console.log(`[${new Date().toISOString()}] ${req.method} request to ${req.url}`);
});

app.get('/', (req, res) => {
const htmlPath = path.join(__dirname, 'public', 'index.html');
    console.log('Looking for HTML at:', htmlPath); 
    
    try {
        const html = fs.readFileSync(htmlPath, 'utf-8');
        console.log('HTML file found, size:', html.length, 'bytes');
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
    } catch (e) {
        console.error('Error reading HTML:', e.message);
        res.status(500).json({ error: 'HTML file not found', path: htmlPath });
    }
});

app.get('/api/movies/all', (req, res) => {
    try {
        const movies = readDb(dbPathMovies);
        
        const staticMovies = [
            { 
                id: 'interstellar', 
                title: 'ИНТЕРСТЕЛЛАР', 
                rating: 9.2, 
                duration: '2ч 38м', 
                genre: 'Фантастика',
                genres: ['Фантастика', 'Драма'],
                isPremiere: true,
                image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSqbMWW7eKBQifHRXb4PRBY67JgAd-DUgzuhw&s&auto=format&fit=crop&w=1000&q=80'
            },
            { 
                id: 'avatar', 
                title: 'АВАТАР 2: ПУТЬ ВОДЫ', 
                rating: 9.5, 
                duration: '3ч 12м', 
                genre: 'Фантастика',
                genres: ['Фантастика', 'Приключения'],
                isPremiere: true,
                image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR-dtZbvWs3CsvRMcySE7PzFAqS6u1ZvLo3Aw&s&auto=format&fit=crop&w=1000&q=80'
            },
            { 
                id: 'madmax', 
                title: 'БЕЗУМНЫЙ МАКС: ФУРИЯ', 
                rating: 8.9, 
                duration: '2ч 25м', 
                genre: 'Экшн',
                genres: ['Экшн', 'Приключения'],
                isPremiere: false,
                image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRlP5ZrnmGt0_LE7199WL5s4b8TjcFuU-LBbA&s&auto=format&fit=crop&w=1000&q=80'
            },
            { 
                id: 'dune', 
                title: 'ДЮНА: ЧАСТЬ ВТОРАЯ', 
                rating: 9.1, 
                duration: '2ч 46м', 
                genre: 'Фэнтези',
                genres: ['Фэнтези', 'Драма'],
                isPremiere: true,
                image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTp585CJubtRDKKsq3ijdUz4nk60B2JxrRC5A&s&auto=format&fit=crop&w=1000&q=80'
            },
            { 
                id: 'matrix', 
                title: 'МАТРИЦА: ВОСКРЕШЕНИЕ', 
                rating: 8.7, 
                duration: '2ч 28м', 
                genre: 'Фантастика',
                genres: ['Фантастика', 'Экшн'],
                isPremiere: false,
                image: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
            },
            { 
                id: 'spiderman', 
                title: 'ЧЕЛОВЕК-ПАУК: НЕТ ПУТИ ДОМОЙ', 
                rating: 8.8, 
                duration: '2ч 28м', 
                genre: 'Экшн',
                genres: ['Экшн', 'Приключения'],
                isPremiere: false,
                image: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
            }
        ];
        
        const allMovies = [...movies];
        staticMovies.forEach(staticMovie => {
            if (!allMovies.some(m => m.id === staticMovie.id)) {
                allMovies.push(staticMovie);
            }
        });
        
        res.json(allMovies);
    } catch (error) {
        res.status(500).json({ error: 'Failed to load movies' });
    }
});

app.get('/movies', (req, res) => {
    const movies = readDb(dbPathMovies);
    res.json(movies);
});

app.post('/movies', (req, res) => {
    const movies = readDb(dbPathMovies);
    const newMovie = {
        id: crypto.randomUUID(),
        title: req.body.title || "Unknown Movie",
        rating: req.body.rating || 0,
        isPremiere: req.body.isPremiere || false,
        genres: req.body.genres || [],
        releaseDate: new Date().toISOString()
    };
    movies.push(newMovie);
    writeDb(dbPathMovies, movies);
    res.status(201).json(newMovie);
});

app.post('/api/book', (req, res) => {
    const { name, phone, email, hallType, date, time, movieId, movieTitle } = req.body;
    
    if (!name || !phone || !email || !hallType || !date || !time || !movieId) {
        return res.status(400).json({ message: 'Все поля обязательны для заполнения' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Некорректный формат Email' });
    }

    const phoneRegex = /^(\+375)(29|33|44|25)\d{7}$/;
    if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
        return res.status(400).json({ message: 'Некорректный номер телефона. Используйте формат +375XXXXXXXXX' });
    }

    const bookingDateTimeStr = `${date}T${time}:00`;
    const bookingDate = new Date(bookingDateTimeStr);
    const now = new Date();

    if (isNaN(bookingDate.getTime())) {
        return res.status(400).json({ message: 'Некорректная дата или время' });
    }

    if (bookingDate < now) {
        return res.status(400).json({ message: 'Нельзя забронировать место в прошлом' });
    }

    const dayOfWeek = bookingDate.getDay();
    const hour = bookingDate.getHours();

    let isOpen = false;

    if (dayOfWeek === 0 || dayOfWeek === 6) {
        if ((hour >= 9 && hour <= 23) || (hour >= 0 && hour <= 2)) {
            isOpen = true;
        }
    } else {
        if ((hour >= 10 && hour <= 23) || (hour >= 0 && hour <= 1)) {
            isOpen = true;
        }
    }

    if (!isOpen) {
        return res.status(400).json({ 
            message: 'В выбранное время кинотеатр закрыт. Пн-Пт: 10:00-02:00, Сб-Вс: 09:00-03:00' 
        });
    }

    const bookings = readDb(dbPathBookings);
    const isTaken = bookings.some(b => 
        b.hallType === hallType && 
        b.date === date && 
        b.time === time &&
        b.movieId === movieId
    );

    if (isTaken) {
        return res.status(409).json({ message: 'На это время, зал и фильм уже есть бронь' });
    }

    const newBooking = {
        id: crypto.randomUUID(),
        name,
        phone,
        email,
        hallType,
        date,
        time,
        movieId,
        movieTitle: movieTitle,
        createdAt: new Date().toISOString()
    };

    bookings.push(newBooking);
    writeDb(dbPathBookings, bookings);

    res.status(201).json({ 
        message: `Бронирование успешно создано!`,
        id: newBooking.id 
    });
});

app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});