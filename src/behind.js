/* 어느 화면에서 Esc 를 누르면 어디로 가는가. 나는 중과 멈춤은 서로 오가고, 다른 화면에서는 한 층 뒤로 간다. 맨 앞(첫 화면)에서는 갈 데가 없다 */
export const behind = (now, { flying }) => ({ play: 'pause', pause: 'play', settings: flying ? 'pause' : 'home', gear: 'home', brief: 'home' })[now] ?? null;
