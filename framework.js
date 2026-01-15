const http = require('http');
const EventEmitter = require('events');

class Application {
    constructor() {
        this.emitter = new EventEmitter();
        this.server = this._createServer();
        this.middlewares = [];
    }

    use(middleware) {
        this.middlewares.push(middleware);
    }

    listen(port, callback) {
        this.server.listen(port, callback);
    }

    addRouter(method, path, handler) {
        this.emitter.on(`[${path}]:[${method}]`, (req, res) => {
            handler(req, res);
        });
    }

    get(path, handler) { this.addRouter('GET', path, handler); }
    post(path, handler) { this.addRouter('POST', path, handler); }
    put(path, handler) { this.addRouter('PUT', path, handler); }
    patch(path, handler) { this.addRouter('PATCH', path, handler); }
    delete(path, handler) { this.addRouter('DELETE', path, handler); }

    _createServer() {
        return http.createServer((req, res) => {
            let body = "";

            req.on('data', (chunk) => {
                body += chunk;
            });

            req.on('end', () => {
                if (body) {
                    try {
                        req.body = JSON.parse(body);
                    } catch (e) {
                        req.body = body;
                    }
                }

                res.send = (data) => {
                    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
                    res.end(data);
                };
                
                res.json = (data) => {
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify(data));
                };

                res.status = (code) => {
                    res.statusCode = code;
                    return res;
                };

                const urlParts = req.url.split('?');
                const path = urlParts[0];
                const queryString = urlParts[1];
                
                req.query = {};
                if (queryString) {
                    queryString.split('&').forEach(pair => {
                        const [key, value] = pair.split('=');
                        req.query[key] = value;
                    });
                }

                this.middlewares.forEach(middleware => middleware(req, res));

                const emitted = this.emitter.emit(`[${path}]:[${req.method}]`, req, res);

                if (!emitted) {
                    const eventNames = this.emitter.eventNames();
                    let matched = false;

                    for (const event of eventNames) {
                        const [routePath, routeMethod] = event.split(']:[').map(s => s.replace(/[\[\]]/g, ''));
                        
                        if (routeMethod !== req.method) continue;

                        const routeParts = routePath.split('/');
                        const reqParts = path.split('/');

                        if (routeParts.length === reqParts.length) {
                            req.params = {};
                            let isMatch = true;

                            for (let i = 0; i < routeParts.length; i++) {
                                if (routeParts[i].startsWith(':')) {
                                    const paramName = routeParts[i].slice(1);
                                    req.params[paramName] = reqParts[i];
                                } else if (routeParts[i] !== reqParts[i]) {
                                    isMatch = false;
                                    break;
                                }
                            }

                            if (isMatch) {
                                this.emitter.emit(event, req, res);
                                matched = true;
                                break;
                            }
                        }
                    }

                    if (!matched) {
                        res.writeHead(404, {'Content-Type': 'application/json'});
                        res.end(JSON.stringify({message: 'Route not found'}));
                    }
                }
            });
        });
    }
}

module.exports = Application;