.PHONY: install start build test typecheck clean

install:
	cd backend && npm install
	cd frontend && npm install

start:
	@trap 'kill 0' INT TERM EXIT; \
	(cd backend && npm run dev) & \
	(cd frontend && npm run dev) & \
	wait

build:
	cd backend && npm run typecheck
	cd frontend && npm run build

test:
	cd backend && npm test
	cd frontend && npm test

typecheck:
	cd backend && npm run typecheck
	cd frontend && npm run typecheck

clean:
	rm -rf backend/node_modules frontend/node_modules backend/dist frontend/dist
