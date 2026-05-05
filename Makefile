.PHONY: install start build test clean

install:
	@echo "TODO: install backend + frontend deps"

start:
	@echo "TODO: start backend + frontend concurrently"

build:
	@echo "TODO: build frontend, type-check backend"

test:
	@echo "TODO: run tests on both ends"

clean:
	rm -rf backend/node_modules frontend/node_modules backend/dist frontend/dist
