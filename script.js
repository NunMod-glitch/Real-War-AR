
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: #101510;
  color: white;
  font-family: Arial, sans-serif;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-image:
    linear-gradient(#0009, #000b),
    url("https://images.unsplash.com/photo-1519608487953-e999c86e7455");
  background-size: cover;
  background-position: center;
}

.menu {
  width: 90%;
  max-width: 430px;
  text-align: center;
  padding: 30px 20px;
  background: #101810dc;
  border: 1px solid #77846b;
  border-radius: 16px;
}

h1 {
  font-size: 38px;
  letter-spacing: 3px;
  color: #d6e3b4;
  margin-bottom: 10px;
}

p {
  font-size: 11px;
  letter-spacing: 2px;
  color: #aab69a;
  margin-bottom: 35px;
}

button {
  width: 100%;
  padding: 17px;
  margin: 8px 0;
  border: 1px solid #82936b;
  background: #34452d;
  color: white;
  font-size: 17px;
  font-weight: bold;
  border-radius: 7px;
  cursor: pointer;
}

button:active {
  background: #667b4c;
}

footer {
  margin-top: 25px;
  font-size: 12px;
  color: #c5d0b5;
}
