from locust import HttpUser, between, task


class CoffeeUser(HttpUser):
    host = "http://127.0.0.1:5000"
    wait_time = between(4, 6)

    def on_start(self):
        if self.client.base_url != CoffeeUser.host or self.client.base_url != "http://127.0.0.1:5000":
            raise ValueError("Only the local test server is supported")
        self.client.trust_env = False

    @task
    def open_menu(self):
        for path in ("/", "/api/products"):
            with self.client.get(path, timeout=3, allow_redirects=False, catch_response=True) as response:
                if response.status_code != 200:
                    response.failure(response.error or f"HTTP {response.status_code}")
                    return
