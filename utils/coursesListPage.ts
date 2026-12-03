// Запоминаем последнюю открытую страницу списка курсов (/course/:page),
// чтобы кнопка «назад к курсам» вела прямо туда, минуя историю браузера.
const KEY = 'lastCoursesListPage';

export const saveCoursesListPage = (page: string | number) => {
    try {
        const n = Number(page);
        if (Number.isInteger(n) && n > 0) localStorage.setItem(KEY, String(n));
    } catch {}
};

export const getCoursesListPath = () => {
    let page = '1';
    try {
        const saved = Number(localStorage.getItem(KEY));
        if (Number.isInteger(saved) && saved > 0) page = String(saved);
    } catch {}
    return `/course/${page}`;
};
