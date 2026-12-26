import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard/', // Закрываем от поисковиков внутренний кабинет
        '/api/',       // Закрываем системные API
        '/admin/',     // Закрываем админку
        '/kunden/',    // Закрываем клиентский кабинет
        '/auth/',      // Закрываем служебные страницы авторизации и сброса пароля
      ],
    },
    sitemap: 'https://kammerjaeger-structon.de/sitemap.xml',
  }
}
