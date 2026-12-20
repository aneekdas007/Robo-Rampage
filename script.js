function sleep(ms) {
	return new Promise(resolve => setTimeout(resolve, ms));
}

var bgCtx = cnv.getContext('2d');
cnv.width = window.innerWidth;
cnv.height = window.innerHeight;
var pCtx = pCnv.getContext('2d');
pCnv.width = window.innerWidth;
pCnv.height = window.innerHeight;
var eCtx = eCnv.getContext('2d');
eCnv.width = window.innerWidth;
eCnv.height = window.innerHeight;
var pBmbCtx = pBmbCnv.getContext('2d');
pBmbCnv.width = window.innerWidth;
pBmbCnv.height = window.innerHeight;
var pBltCtx = pBltCnv.getContext('2d');
pBltCnv.width = window.innerWidth;
pBltCnv.height = window.innerHeight;
var eBltCtx = eBltCnv.getContext('2d');
eBltCnv.width = window.innerWidth;
eBltCnv.height = window.innerHeight;

var style = document.createElement('style');
document.head.appendChild(style);
var player;
var enemies = [], platforms = [];
var bullets = {
	p: [],
	e: []
}
var aim, dot;
var oldPos = {}, imgs = {};
var angle = 0, generateEnemies = true;
var speedMultiply = localStorage.roboSpeed || 1;
var score = 0, gameReady = false
var frames = 0, fps = 0, startTime;

for(var i=1; i<=8; i++){
	var img = new Image();
	img.src = 'assets/run/r'+i+'.png';
	imgs['r'+i] = img;
	img = new Image();
	img.src = 'assets/run/l'+i+'.png';
	imgs['l'+i] = img;
}
for(var i=1; i<=2; i++){
	var str = (i==1) ? 'L' : 'R';
	var img = new Image();
	img.src = 'assets/idle/idle'+str+'.png';
	imgs['idle'+str] = img;
	img = new Image();
	img.src = 'assets/fly/fly'+str+'.png';
	imgs['fly'+str] = img;
	img = new Image();
	img.src = 'assets/enemy/e'+str+'.png';
	imgs['e'+str] = img;
}
var img = new Image();
img.src = 'assets/fly/fire.png';
imgs.fire = img;
img = new Image();
img.src = 'assets/enemy/e.png';
imgs.e = img;
img = new Image();
img.src = 'assets/others/tile.png';
imgs.tile = img;

var fpsTimeout, continueFPS;
function getFPS() {
	if (!fpsTimeout) {
		continueFPS = true;
		fpsTimeout = setTimeout(() => {
			continueFPS = false;
		},5000);
	}
	if (continueFPS) {
		frames++;
		window.requestAnimationFrame(getFPS);
	}
	else {
		fps = 40//frames/5;
		speedMultiply = 60/fps;
	}
}

async function loadGame(){
	if (frames == 0) {
		startTime = Date.now();
		//getFPS();
	}

	var loaded = true;
	for(var i in imgs){
		if (!imgs[i].complete || imgs[i].naturalHeight == 0) {
			loaded = false;
			break;
		}
	}
	if (loaded && !continueFPS) {
		gameReady = true;
		loadBar.classList.remove('loadA');
		loadBar.classList.add('loadB');
		await sleep(1000);
		loadArea.classList.add('hidden');
		htpBtnArea.classList.remove('hidden');
		introBox.classList.remove('hidden');
	}
	else{
		window.requestAnimationFrame(loadGame);
	}
}

function toRad(deg){
	return Math.PI/180 * deg;
}
function toDeg(rad){
	return 180/Math.PI * rad;
}
function getRandInt(min, max){
	return Math.floor(Math.random() * (max - min + 1) + min);
}

function drawArc(x,y,r,sa,ea,color,ctx,type){
	ctx.beginPath();
	ctx.fillStyle = color;
	ctx.strokeStyle = color;
	ctx.arc(x,y,r,toRad(sa),toRad(ea));
	if (type == 'stroke') {
		ctx.stroke();
	}
	else{
		ctx.fill();
	}
}

function distance(obj1, obj2){
	var delX = obj2.mid.x - obj1.mid.x;
	var delY = obj2.mid.y - obj1.mid.y;
	var dist = Math.sqrt(delX*delX + delY*delY);
	return dist;
}

function wallCollision(obj){
	var val = false;
	if ((obj.x <= 0 && obj.vel.x < 0) || (obj.x+obj.w >= cnv.width && obj.vel.x > 0)) {
		if (obj.id != 'pf') {
			obj.lastVel.x = obj.vel.x;
			obj.vel.x = 0;
		}
		val = true;
	}
	if ((obj.y <= 0 && obj.vel.y < 0) || (obj.y+obj.h >= cnv.height && obj.vel.y > 0)) {
		if (obj.id != 'pf') {
			obj.lastVel.x = obj.vel.x;
			obj.vel.y = 0;
		}
		val = true;
	}
	return val;
}

function bulletCollision(blt){
	var val = false;
	var right = left = up = down = false;

	if (blt.char == 'p') {
		for(var i=0; i<enemies.length; i++){
			var en = enemies[i];
			if (en.animate) {
				if(en.x <= blt.x && blt.x <= en.x+en.w)
					right = true;
				if(en.x <= blt.x+blt.w && blt.x+blt.w <= en.x+en.w)
					left = true;
				if(en.y <= blt.y && blt.y <= en.y+en.h)
					down = true;
				if (en.y <= blt.y+blt.h && blt.y+blt.h <= en.y+en.h)
					up = true;

				if ((right || left) && (down || up)) {
					val = true;
					en.health--;
				}
			}
			right = left = up = down = false;
		}
	}
	else if (blt.char == 'e') {
		if(player.x <= blt.x && blt.x <= player.x+player.w)
			right = true;
		if(player.x <= blt.x+blt.w && blt.x+blt.w <= player.x+player.w)
			left = true;
		if(player.y <= blt.y && blt.y <= player.y+player.h)
			down = true;
		if (player.y <= blt.y+blt.h && blt.y+blt.h <= player.y+player.h)
			up = true;
		if ((right || left) && (down || up)) {
			val = true;
			player.health--;
		}
		right = left = up = down = false;
	}
	return val;
}

function checkCollision(obj){
	var val = false;
	var right = left = up = down = false;
	val = wallCollision(obj);

	for(var i=0; i<platforms.length; i++){
		var pf = platforms[i];
		if(pf.x <= obj.x && obj.x <= pf.x+pf.w)
			right = true;
		if(pf.x <= obj.x+obj.w && obj.x+obj.w <= pf.x+pf.w)
			left = true;
		if(pf.y <= obj.y && obj.y <= pf.y+pf.h)
			down = true;
		if (pf.y <= obj.y+obj.h && obj.y+obj.h <= pf.y+pf.h)
			up = true;

		if ((right || left) && (down || up)) {
			val = true;
			if(left && right){
				left = right = false;
			}
			if(up && down){
				up = down = false;
			}
			if ((left && obj.vel.x > 0) || (right && obj.vel.x < 0)) {
				obj.lastVel.x = obj.vel.x;
				obj.vel.x = 0;
			}
			if ((up && obj.vel.y > 0) || (down && obj.vel.y < 0)) {
				obj.lastVel.x = obj.vel.x;
				obj.vel.y = 0;
			}
		}
		right = left = up = down = false;
	}
	return val;
}

function createCircle(X, Y, R, color, id, char, ctx){
	this.self = this;
	this.x = X;
	this.y = Y;
	this.r = R;
	this.color = color;
	this.vel = {x:0, y:0, val:player.bulletVel.val};
	this.lastVel = {x:0, y:0};
	this.gravity = 0.5*speedMultiply;
	this.animate = true;
	this.id = id;
	this.char = char;
	this.ctx = ctx;
	this.freeze = false;

	drawArc(this.x,this.y,this.r,0,360,this.color,this.ctx);
	drawArc(this.x,this.y,this.r,0,360,'black',this.ctx,'stroke');

	this.move = function(){
		this.ctx.clearRect(this.x-this.r-1,this.y-this.r-1,this.r*2+2,this.r*2+2);
		var collide = checkCollision(this.self);
		var targetCollide = bulletCollision(this.self);
		if (collide || targetCollide) {
			this.animate = false;
		}
		else{
			this.x += this.vel.x;
			this.y += this.vel.y;
			drawArc(this.x,this.y,this.r,0,360,this.color,this.ctx);
			drawArc(this.x,this.y,this.r,0,360,'black',this.ctx,'stroke');
			if (this.id == 'aim') {
				drawArc(aimer.x,aimer.y,aimer.r,0,360,aimer.color,aimer.ctx);
				drawArc(aimer.x,aimer.y,aimer.r,0,360,'black',aimer.ctx,'stroke');
			}
		}
		if (this.animate) {
			if (this.freeze) {
				this.lastVel.x = this.vel.x;
				this.vel.x = 0;
				this.vel.y = 0;
			}
			window.requestAnimationFrame(this.move.bind(this));
		}
		else{
			this.ctx.clearRect(this.x-this.r-1,this.y-this.r-1,this.r*2+2,this.r*2+2);
		}
	}
}

function createBars(obj){
	this.self = this;
	this.obj = obj;
	this.hFrac = this.obj.health/this.obj.totalHealth;
	this.jFrac = this.obj.jet/this.obj.totalJet;
	this.ctx = obj.ctx;

	this.ctx.beginPath();
	this.thb = {x:60, y:20, w: 300, h: 20};
	this.ctx.fillStyle = 'white';
	this.ctx.fillRect(this.thb.x,this.thb.y,this.thb.w,this.thb.h);
	this.ctx.fillStyle = 'red';
	if (this.obj.health == 1/0) {
		this.hFrac = 1;
		this.ctx.fillStyle = 'gold';
	}
	var h = this.hFrac * (this.thb.w-2*2);
	this.ctx.fillRect(this.thb.x+2,this.thb.y+2,h,this.thb.h-2*2);

	this.ctx.beginPath();
	this.tjb = {x:60, y:60, w: 300, h: 20};
	this.ctx.fillStyle = 'white';
	this.ctx.fillRect(this.tjb.x,this.tjb.y,this.tjb.w,this.tjb.h);
	this.ctx.fillStyle = 'blue';
	var j = this.jFrac * (this.tjb.w-2*2);
	this.ctx.fillRect(this.tjb.x+2,this.tjb.y+2,j,this.tjb.h-2*2);

	this.move = function(){
		this.hFrac = this.obj.health/this.obj.totalHealth;
		this.jFrac = this.obj.jet/this.obj.totalJet;

		if (this.obj.animate) {
			this.ctx.clearRect(this.thb.x-1,this.thb.y-1,this.thb.w+2,this.thb.h+2);
			this.ctx.beginPath();
			this.ctx.fillStyle = 'white';
			this.ctx.fillRect(this.thb.x,this.thb.y,this.thb.w,this.thb.h);
			this.ctx.fillStyle = 'red';
			if (this.obj.health == 1/0) {
				this.hFrac = 1; 
				this.ctx.fillStyle = 'gold';
			}
			var h = this.hFrac * (this.thb.w-2*2);
			if (this.obj.health >= 0) {
				this.ctx.fillRect(this.thb.x+2,this.thb.y+2,h,this.thb.h-2*2);
			}

			this.ctx.clearRect(this.tjb.x-1,this.tjb.y-1,this.tjb.w+2,this.tjb.h+2);
			this.ctx.beginPath();
			this.ctx.fillStyle = 'white';
			this.ctx.fillRect(this.tjb.x,this.tjb.y,this.tjb.w,this.tjb.h);
			this.ctx.fillStyle = 'blue';
			var j = this.jFrac * (this.tjb.w-2*2);
			if (this.obj.jet >= 0) {
				this.ctx.fillRect(this.tjb.x+2,this.tjb.y+2,j,this.tjb.h-2*2);
			}
		}
	}

}

function createHealth(obj){
	this.self = this;
	this.obj = obj;
	this.hFrac = this.obj.health/this.obj.totalHealth;
	this.ctx = obj.ctx;

	this.totalBar = {
		x: 0,
		y: 0,
		w: 0,
		h: 0,
	}
	this.totalBar.x = this.obj.x - 10;
	this.totalBar.y = this.obj.y + this.obj.h + 5;
	this.totalBar.w = this.obj.w + 2*10;
	this.totalBar.h = 5;
	this.healthBar = {
		x: 0,
		y: 0,
		w: 0,
		h: 0,
	}
	this.healthBar.x = this.totalBar.x + 1;
	this.healthBar.y = this.totalBar.y + 1;
	this.healthBar.w = this.totalBar.w - 2*1;
	this.healthBar.w = this.hFrac*this.healthBar.w;
	this.healthBar.h = 3;

	this.ctx.fillStyle = 'white';
	this.ctx.fillRect(this.totalBar.x,this.totalBar.y,this.totalBar.w,this.totalBar.h);
	this.ctx.fillStyle = 'red';
	this.ctx.fillRect(this.healthBar.x,this.healthBar.y,this.healthBar.w,this.healthBar.h);

	this.move = function(){
		this.ctx.clearRect(this.totalBar.x-1,this.totalBar.y-1,this.totalBar.w+2,this.totalBar.h+2);

		if (this.obj.animate) {
			this.hFrac = this.obj.health/this.obj.totalHealth;
			this.totalBar = {
				x: 0,
				y: 0,
				w: 0,
				h: 0,
			}
			this.totalBar.x = this.obj.x - 10;
			this.totalBar.y = this.obj.y + this.obj.h + 5;
			this.totalBar.w = this.obj.w + 2*10;
			this.totalBar.h = 5;
			this.healthBar = {
				x: 0,
				y: 0,
				w: 0,
				h: 0,
			}
			this.healthBar.x = this.totalBar.x + 1;
			this.healthBar.y = this.totalBar.y + 1;
			this.healthBar.w = this.totalBar.w - 2*1;
			this.healthBar.w = this.hFrac*this.healthBar.w;
			this.healthBar.h = 3;

			this.ctx.fillStyle = 'white';
			this.ctx.fillRect(this.totalBar.x,this.totalBar.y,this.totalBar.w,this.totalBar.h);
			this.ctx.fillStyle = 'red';
			if (this.obj.health >= 0) {
				this.ctx.fillRect(this.healthBar.x,this.healthBar.y,this.healthBar.w,this.healthBar.h);
			}
		}
	}
}

function createPlatform(X, Y, W, H, color, ID, ctx){
	this.self = this;
	this.x = X;
	this.y = Y;
	this.w = W;
	this.h = H;
	this.color = color;
	this.vel = {x:0, y:0, val:10*speedMultiply};
	this.lastVel = {x:0, y:0};
	this.gravity = 0.3;
	this.id = ID;
	this.ctx = ctx;
	this.freeze = false;
	this.animate = true;

	var randInt = getRandInt(0,1);
	var velSign = (randInt == 1) ? 1 : -1;
	this.vel.x = velSign * this.vel.val;
	this.ctx.drawImage(imgs.tile,this.x,this.y,this.w,this.h);

	this.move = function(){
		this.ctx.clearRect(this.x-1,this.y-1,this.w+2,this.h+2);
		
		if (platforms[0] != this.self) {
			if (wallCollision(this.self)) {
				this.vel.x *= -1;
			}
			this.x += this.vel.x;
		}

		this.ctx.drawImage(imgs.tile,this.x,this.y,this.w,this.h);
		if (this.animate) {
			if (this.freeze) {
				this.lastVel.x = this.vel.x;
				this.vel.x = 0;
				this.vel.y = 0;
			}
			window.requestAnimationFrame(this.move.bind(this));
		}
	}
}

function genPlatform(x,y,w,h,color){
	var pf = new createPlatform(x,y,w,h,color||'green','pf',bgCtx);
	pf.move();
	platforms.push(pf);
}

function onPlatform(obj){
	var val = false;

	for(var i=0; i<platforms.length; i++){
		var pf = platforms[i];
		if (pf.x+pf.w >= 0 && pf.x <= cnv.width){
			if ((pf.x <= obj.x && obj.x <= pf.x+pf.w ||
					pf.x <= obj.x+obj.w && obj.x+obj.w <= pf.x+pf.w) &&
				(obj.y <= pf.y && obj.y+obj.h >= pf.y)) {
				val = true;
				break;
			}
		}
	}
	return val;
}

async function reload(){
	if (!player.reloading) {
		player.firing = false;
		player.reloading = true;
		gunImg.src = 'assets/weapons/empty.gif';
		setTimeout(function(){
			gunImg.src = 'assets/weapons/reload.gif';
		},750);
		await sleep(1500);
		gunImg.src = 'assets/weapons/gun.png';
		player.bullets = player.totalBullets;
		player.reloading = false;
		bltCount.innerHTML = player.bullets;
	}
}

function createPlayer(X, Y, W, H, color, id, ctx){
	this.self = this;
	this.x = X + 20;
	this.y = Y;
	this.w = W - 40;
	this.h = H;
	this.draw = {
		x: X,
		w: W
	}
	this.color = color;
	this.id = id;
	this.vel = {x:0, y:0, val:20*speedMultiply};
	this.lastVel = {x:1, y:0};
	this.mid = {x:0, y:0};
	this.bulletVel = {x:0, y:0, val:20*speedMultiply};
	this.gravity = 0.5*speedMultiply;
	this.firing = false;
	this.totalHealth = 30;
	this.health = 30;
	this.totalJet = 100;
	this.jet = 100;
	this.bullets = 100;
	this.totalBullets = 100;
	this.reloading = false;
	this.ctx = ctx;
	this.animate = true;
	this.freeze = false;
	this.animCount = 1;
	this.bars = new createBars(this.self);
	this.bomb = true;
	this.bombTime = 100;
	this.maxBombTime = 100;
	lastTime = 0;

	this.ctx.drawImage(imgs.r1,this.draw.x,this.y,this.draw.w,this.h);

	this.move = async function(timestamp){
		if (this.health < this.totalHealth && !this.freeze) {
			this.health += 0.05*speedMultiply;
		}

		if (this.vel.y < 0) {
			if (this.jet > 1 && !this.freeze) {
				this.jet -= 1;
			}
			else{
				this.vel.y = 0;
			}
		}
		else{
			if (this.jet < this.totalJet && !this.freeze) {
				this.jet += 0.25*speedMultiply;
			}
		}
		checkCollision(this.self);
		this.ctx.clearRect(this.draw.x-1,this.y-1,this.draw.w+2,this.h+20);
		if (this.health <= 0) {
			gameOver();
		}

		this.x += this.vel.x;
		this.y += this.vel.y;
		this.draw.x += this.vel.x;
		this.mid.x = (this.draw.x + this.draw.x+this.draw.w)/2;
		this.mid.y = (this.y + this.y+this.h)/2;

		if (!onPlatform(this.self) && !this.freeze) {
			this.vel.y += this.gravity;
		}
		else{
			this.vel.y = 0;
		}

		var hFrac = this.health/this.totalHealth;
		var jFrac = this.jet/this.totalJet;
		if (hFrac == 1/0) {
			hFrac = 1;
		}
		if (jFrac == 1/0) {
			jFrac = 1;
		}
		this.bars.move();

		if (this.vel.x > 0) {
			if (this.vel.y == 0) {
				if (this.animCount > 8) {
					this.animCount = 1;
				}
				this.ctx.drawImage(imgs['r'+this.animCount],this.draw.x,this.y,this.draw.w,this.h);
				this.animCount++;
			}
			else{
				this.ctx.drawImage(imgs.flyR,this.draw.x,this.y,this.draw.w,this.h);
			}
		}
		else if (this.vel.x < 0) {
			if (this.vel.y == 0) {
				if (this.animCount > 8) {
					this.animCount = 1;
				}
				this.ctx.drawImage(imgs['l'+this.animCount],this.draw.x,this.y,this.draw.w,this.h);
				this.animCount++;
			}
			else{
				this.ctx.drawImage(imgs.flyL,this.draw.x,this.y,this.draw.w,this.h);
			}
		}
		else if (this.vel.x == 0) {
			if (this.firing) {
				var dir = Math.cos(angle);
				if (dir < 0) {
					this.ctx.drawImage(imgs.idleL,this.draw.x,this.y,this.draw.w,this.h);
				}
				else{
					this.ctx.drawImage(imgs.idleR,this.draw.x,this.y,this.draw.w,this.h);
				}
			}
			else{
				if (this.lastVel.x < 0) {
					this.ctx.drawImage(imgs.idleL,this.draw.x,this.y,this.draw.w,this.h);
				}
				else {
					this.ctx.drawImage(imgs.idleR,this.draw.x,this.y,this.draw.w,this.h);
				}
			}
		}

		if (this.vel.y < 0) {
			if (this.vel.x == 0) {
				if (this.lastVel.x < 0) {
					this.ctx.drawImage(imgs.fire,this.draw.x+27,this.y+this.h-5,20,20);
					this.ctx.drawImage(imgs.fire,this.draw.x+59,this.y+this.h-5,20,20);
				}
				else{
					this.ctx.drawImage(imgs.fire,this.draw.x+20,this.y+this.h-5,20,20);
					this.ctx.drawImage(imgs.fire,this.draw.x+52,this.y+this.h-5,20,20);
				}
			}
			else if (this.vel.x > 0) {
				this.ctx.drawImage(imgs.fire,this.draw.x+20,this.y+this.h-5,20,20);
				this.ctx.drawImage(imgs.fire,this.draw.x+42,this.y+this.h-5,20,20);
			}
			else if (this.vel.x < 0) {
				this.ctx.drawImage(imgs.fire,this.draw.x+40,this.y+this.h-5,20,20);
				this.ctx.drawImage(imgs.fire,this.draw.x+62,this.y+this.h-5,20,20);
			}
		}
		await sleep(1.5/speedMultiply)
		window.requestAnimationFrame(this.move.bind(this));
	}

	this.fire = async function(){
		var time = 50;
		if (this.bullets == 0) {
			this.bullets = this.totalBullets;
			this.reloading = true;
			time = 1500;
		}
		await sleep(time);
		bltCount.innerHTML = this.bullets;
		this.reloading = false;
		if (this.bullets == 0) {
			gunImg.src = 'assets/weapons/empty.gif';
			setTimeout(function(){
				gunImg.src = 'assets/weapons/reload.gif';
			},750);
		}
		else{
			gunImg.src = 'assets/weapons/gun.png';
		}
		if (this.firing && !this.reloading) {
			var r = 5;
			var bullet = new createCircle(this.mid.x,this.mid.y,r,'gold','blt','p',pBltCtx);
			this.bulletVel.x = this.bulletVel.val * Math.cos(angle);
			this.bulletVel.y = this.bulletVel.val * Math.sin(angle);
			bullet.vel.x = this.bulletVel.x;
			bullet.vel.y = this.bulletVel.y;
			bullet.move();
			bullets.p.push(bullet);
			this.bullets--;
			if (this.bullets == 0) {
				gunImg.src = 'assets/weapons/empty.gif';
				setTimeout(function(){
					gunImg.src = 'assets/weapons/reload.gif';
				},750);
			}
			else{
				gunImg.src = 'assets/weapons/gun.png';
			}
			bltCount.innerHTML = this.bullets;
			if (this.firing && !this.freeze && !this.reloading) {
				window.requestAnimationFrame(this.fire.bind(this));
			}
		}
	}
}

function createEnemy(X, Y, W, H, color, ID, ctx){
	this.self = this;
	this.x = X;
	this.y = Y;
	this.w = W;
	this.h = H;
	this.color = color;
	this.vel = {x:0, y:0, val: 10*speedMultiply};
	this.lastVel = {x:0, y:0};
	this.mid = {x:0, y:0};
	this.bulletVel = {x:0, y:0, val:20*speedMultiply}; 
	this.id = ID;
	this.angle = 0;
	this.timeout = 0;
	this.boolTimeout = false;
	this.animate = true;
	this.totalHealth = 5;
	this.health = 5;
	this.ctx = ctx;
	this.freeze = false;
	this.hb = new createHealth(this.self);

	this.ctx.drawImage(imgs.e,this.x,this.y,this.w,this.h);

	this.move = function(){
		checkCollision(this.self);
		this.ctx.clearRect(this.x-1,this.y-1,this.w+2,this.h+2);
		if (this.health <= 0) {
			this.animate = false;
			score += 10;
			if (Number(localStorage.roboScore) < score) {
				localStorage.roboScore = score;
			}
		}
		
		this.x += this.vel.x;
		this.y += this.vel.y;
		this.mid.x = (this.x + this.x+this.w)/2;
		this.mid.y = (this.y + this.y+this.h)/2;

		if (!this.boolTimeout) {
			setTimeout(()=>{
				this.boolTimeout = false;
				if (!this.freeze) {
					this.timeout++;
				}
			},1000);
		}

		if (this.timeout % 2 == 0) { //static
			if (!this.boolTimeout) {
				this.boolTimeout = true;
				this.lastVel.x = this.vel.x;
				this.vel.x = 0;
				this.vel.y = 0;
				let delX = player.mid.x - this.mid.x;
				let delY = player.mid.y - this.mid.y;
				this.angle = Math.atan2(delY,delX);
			}
		}
		else if (this.timeout % 2 == 1){ //dynamic
			if (!this.boolTimeout) {
				this.boolTimeout = true;
			}
			let delX = player.mid.x - this.mid.x;
			let delY = player.mid.y - this.mid.y;
			this.angle = Math.atan2(delY,delX);
			if (distance(this.self,player) >= 200) {
				this.vel.x = this.vel.val * Math.cos(this.angle);
				this.vel.y = this.vel.val * Math.sin(this.angle);
			}
			else{
				this.lastVel.x = this.vel.x;
				this.vel.x = 0;
				this.vel.y = 0;				
			}
		}

		this.hb.move();
		if (this.vel.x == 0) {
			this.ctx.drawImage(imgs.e,this.x,this.y,this.w,this.h);
		}
		else if (this.vel.x > 0) {
			this.ctx.drawImage(imgs.eR,this.x,this.y,this.w,this.h);
		}
		else if (this.vel.x < 0) {
			this.ctx.drawImage(imgs.eL,this.x,this.y,this.w,this.h);
		}
		if (this.animate) {
			if (this.freeze) {
				this.lastVel.x = this.vel.x;
				this.vel.x = 0;
				this.vel.y = 0;
			}
			window.requestAnimationFrame(this.move.bind(this));
		}
		else{
			this.ctx.clearRect(this.x-1,this.y-1,this.w+2,this.h+2);
		}
	}

	this.fire = async function(){
		var time = 100;
		await sleep(time);
		var r = 5;
		var bullet = new createCircle(this.mid.x,this.mid.y,r,'purple','blt','e',eBltCtx);
		this.bulletVel.x = this.bulletVel.val * Math.cos(this.angle);
		this.bulletVel.y = this.bulletVel.val * Math.sin(this.angle);
		bullet.vel.x = this.bulletVel.x;
		bullet.vel.y = this.bulletVel.y;
		bullet.move();
		bullets.e.push(bullet);
		if (this.animate && !this.freeze) {
			window.requestAnimationFrame(this.fire.bind(this));
		}
	}
}

function gameOver(){
	generateEnemies = false;
	player.freeze = true;
	player.firing = false;

	for(var i=0; i<platforms.length; i++){
		platforms[i].freeze = true;
	}
	for(var i=0; i<enemies.length; i++){
		enemies[i].freeze = true;
	}
	for(var i=0; i<bullets.p.length; i++){
		var b = bullets.p[i];
		if (b.animate) {
			b.animate = false;
		}
	}
	for(var i=0; i<bullets.e.length; i++){
		var b = bullets.e[i];
		if (b.animate) {
			b.animate = false;
		}
	}

	notifyHighScore.innerHTML = localStorage.roboScore;
	notifyScore.innerHTML = score;
	notifyBox.classList.remove('hidden');
}

async function bombAttack(){
	if(!player.bomb){
		return;
	}
	else{
		player.bomb = false;
		player.bombTime = 0;
		var rad = 28;
		bgCtx.clearRect(550-rad,60-rad,rad*2,rad*2);
		var timeout = 10*1000;

		var inter = setInterval(function(){
			bgCtx.clearRect(550-rad,60-rad,rad*2,rad*2);
			player.bombTime++;
			var ea = player.bombTime/player.maxBombTime * 360;
			drawArc(550,60,rad-1,0,ea,'blue',bgCtx,'stroke');
			drawArc(550,60,rad-2,0,ea,'blue',bgCtx,'stroke');
		},timeout/100);
		bmbCount.innerHTML = '0';
		setTimeout(function(){
			player.bomb = true;
			bmbCount.innerHTML = '1';
			player.bombTime = player.maxBombTime;
			drawArc(550,60,rad-1,0,360,'blue',bgCtx,'stroke');
			drawArc(550,60,rad-2,0,360,'blue',bgCtx,'stroke');
			clearInterval(inter);
		},timeout);
	}

	var ctx = pBmbCtx;
	var x = player.mid.x, y = player.mid.y, r = 20;
	for(var i=1; i<=30; i++){
		for(var j=0; j<enemies.length; j++){
			var e = enemies[j];
			if (e.animate) {
				var dx = e.mid.x - x;
				var dy = e.mid.y - y;
				var dist = Math.sqrt(dx*dx + dy*dy);
				if (dist <= r) {
					e.animate = false;
					score += 10;
					if (Number(localStorage.roboScore) < score) {
						localStorage.roboScore = score;
					}
				}
			}
		}
		drawArc(x,y,r,0,360,'gold',ctx,'stroke');
		setTimeout(function(){
			ctx.clearRect(x-r-1,y-r-1,r*2+2,r*2+2);
		},1000);
		r += 6;
		await sleep(10);
	}
}

async function genEnemy(){
	if (generateEnemies) {
		var waitTime = getRandInt(2,5);
		await sleep(waitTime*1000);
		var x = getRandInt(50, cnv.width-100);
		var y = getRandInt(50, 30/100*cnv.height);
		if (generateEnemies) {
			var enemy = new createEnemy(x,y,50,50,'red','e',eCtx);
			enemy.move();
			enemy.fire();
			enemies.push(enemy);
			window.requestAnimationFrame(genEnemy);
		}
	}
}

document.onkeydown = function(e){
	if (introBox.classList.contains('hidden') &&
		gameArea.classList.contains('hidden') &&
		!howToPlay.classList.contains('hidden')) {
		if (e.key == 'Enter') {
			okayBtn.click();
		}
	}
	else if (!introBox.classList.contains('hidden') &&
		gameArea.classList.contains('hidden') &&
		howToPlay.classList.contains('hidden')) {
		if (e.key == 'Enter') {
			start.click();
		}
	}
	else if (!gameArea.classList.contains('hidden')) {
		if (!player.freeze) {
			if (e.altKey && e.key == 'Enter') {
				speedMultiply = prompt("Enter Speed Multiply Factor");
				localStorage.roboSpeed = speedMultiply;
				location.reload();
			}
			if (e.key == 'ArrowLeft') {
				player.vel.x = -player.vel.val;
			}
			if (e.key == 'ArrowRight') {
				player.vel.x = +player.vel.val;
			}
			if (e.key == 'ArrowUp') {
				if (player.jet > 0) {
					player.vel.y = -player.vel.val;
				}
			}
			if (e.key == 'ArrowDown') {
				player.vel.y = +player.vel.val;
			}
			if (e.ctrlKey) {
				reload();
			}
			if (e.ctrlKey && e.altKey && e.shiftKey) {
				if (player.health != 1/0) {
					player.health = 1/0;
				}
				else{
					player.health = player.totalHealth;
				}
			}
		}
	}
}
document.onkeyup = function(e){
	if (!gameArea.classList.contains('hidden')) {
		if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') {
			player.lastVel.x = player.vel.x;
			player.vel.x = 0;
		}
		if (e.key == 'ArrowUp' || e.key == 'ArrowDown') {
			player.lastVel.x = player.vel.x;
			player.vel.y = 0;
		}
	}
}

document.onmousedown = function(e){
	if (!gameArea.classList.contains('hidden')) {
		if (e.buttons === 1) {
			if (!player.firing && !player.freeze && !player.reloading) {
				player.firing = true;
				player.fire();
			}
		}
		if (e.buttons === 2 && !player.freeze) {
			bombAttack();
		}
	}
}

document.onmouseup = function(e){
	if (!gameArea.classList.contains('hidden')) {
		player.firing = false;
	}
}

document.onmousemove = function(e){
	if (!gameArea.classList.contains('hidden')) {
		if (player && !player.freeze) {
			oldPos = {
				x: aim.x,
				y: aim.y
			}
			
			newPos.x = e.pageX;
			newPos.y = e.pageY;
			var shift = {
				x: newPos.x - oldPos.x,
				y: newPos.y - oldPos.y
			};
			var dist = Math.sqrt(shift.x*shift.x + shift.y*shift.y);
			/*if (dist > aim.r) {
				oldPos.x= player.mid.x;
				oldPos.y= player.mid.y;
				shift.x = newPos.x - oldPos.x,
				shift.y = newPos.y - oldPos.y
			}*/
			angle = Math.atan2(shift.y,shift.x);
			aimer.x = aim.x + (aim.r/2) * Math.cos(angle);
			aimer.y = aim.y + (aim.r/2) * Math.sin(angle);
			var x = player.bulletVel.val * Math.cos(angle);
			var y = player.bulletVel.val * Math.sin(angle);
			player.bulletVel.x = x;
			player.bulletVel.y = y;
		}
	}
}

replay.onclick = function(){
	location.reload();
}
qsMark.onclick = function(){
	htpBtnArea.classList.add('hidden');
	introBox.classList.add('hidden');
	howToPlay.classList.remove('hidden');
}
okayBtn.onclick = function(){
	howToPlay.classList.add('hidden');
	htpBtnArea.classList.remove('hidden');
	introBox.classList.remove('hidden');
}
start.onclick = function(){
	if (gameReady) {
		introBox.classList.add('hidden');
		htpBtnArea.classList.add('hidden');
		howToPlay.classList.add('hidden');
		gameArea.classList.remove('hidden');
		startGame();
	}
}

/*document.ontouchstart = function(e){
	alert('This Game cannot be run in mobile phones, as it is specifically developed for Computers');
	window.close();
}*/


loadGame();

async function startGame(){
	if (gameReady) {
		if (!localStorage.roboScore) {
			localStorage.roboScore = 0;
		}

		player = new createPlayer(100,100,100,100,'blue','p',pCtx);
		enemies = [];
		platforms = [];
		bullets = {
			p: [],
			e: []
		}
		aim = new createCircle(cnv.width-100,cnv.height-100,50,'gray','aim','aim',bgCtx);
		aimer = new createCircle(cnv.width-75,cnv.height-100,25,'brown','aimer','aim',bgCtx);
		aim.move();
		var bombRad = 28;
		drawArc(550,60,bombRad-1,0,360,'blue',bgCtx,'stroke');
		drawArc(550,60,bombRad-2,0,360,'blue',bgCtx,'stroke');
		oldPos = {
			x: aim.x,
			y: aim.y
		}, newPos = {};
		angle = toRad(0);
		genPlatform(-50,cnv.height-30,cnv.width+100,30);
		var randPos = getRandInt(50,cnv.width-250);
		genPlatform(randPos,350,200,25);
		randPos = getRandInt(50,cnv.width-200);
		genPlatform(randPos,150,150,25);
		genEnemy();
		player.move();
	}
}