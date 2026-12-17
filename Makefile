.PHONY: test serve

serve:
	python3 -m http.server 8000 --bind 127.0.0.1 --directory docs

test:
	python3 -B -m unittest discover -s tests
