/**
 * Lê o cabeçalho Cookie e deixa os valores em request.cookies (o AuthMiddleware lê o auth_token daqui).
 * O websocket usa este mesmo middleware no handshake (io.engine.use), então a leitura do cookie fica num lugar só.
 */
export default function ParseCookiesMiddleware(request, response, next) {
    const cookieHeader = request.headers.cookie;
    request.cookies = {};

    if (cookieHeader) {
        cookieHeader.split(';').forEach((cookie) => {
            const [name, ...value] = cookie.split('=');
            request.cookies[name.trim()] = decodeURIComponent(value.join('=').trim());
        });
    }

    next();
}
