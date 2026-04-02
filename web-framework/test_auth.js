const testSignup = async () => {
  try {
    const res = await fetch("http://localhost:3000/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test User", email: "test2@example.com", password: "password123" })
    });
    
    const data = await res.text();
    console.log("Signup Status:", res.status);
    console.log("Signup Body:", data);
  } catch(e) {
    console.error(e);
  }
};

const testLogin = async () => {
  try {
    const res = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test2@example.com", password: "password123" })
    });
    
    const data = await res.text();
    console.log("Login Status:", res.status);
    console.log("Login Body:", data);
  } catch(e) {
    console.error(e);
  }
};

testSignup().then(() => testLogin());
