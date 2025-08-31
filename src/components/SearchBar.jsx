import React from "react";

const SearchBar = ({ onSearch }) => {
  const searchHandle = (event) => {
    // console.log(event.target.value);
    onSearch(event);
  };
  return (
    <div className="form-container">
      <form action="form-wrapper">
        <input
          type="text"
          id="search"
          placeholder="search for...  "
          onChange={searchHandle}
        />
      </form>
    </div>
  );
};

export default SearchBar;
