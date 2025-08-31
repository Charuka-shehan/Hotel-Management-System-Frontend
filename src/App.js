import React, { useState } from "react";
import StudentCard from "./components/StudentCard";
import SearchBar from "./components/SearchBar";
import "./App.css";

function App() {
  const [text, setText] = useState(10);
  const searchChange = (event) => {
    console.log(event.target.value);
    setText(event.target.value);
  };
  return (
    <div>
      <h1> My React App</h1>
      <SearchBar onSearch={searchChange} />
      <div>
        <p id="sample-text">{text}</p>
      </div>
      <StudentCard name="Amal" age={20} homeTown="Gampaha" />
      <StudentCard name="Nimal" age={21} homeTown="kandy" />
      <StudentCard name="Kamal" age={19} homeTown="Galle" />
    </div>
  );
}

export default App;
