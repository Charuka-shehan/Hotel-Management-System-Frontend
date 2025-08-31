import React from "react";
import PropTypes from "prop-types";

// const Student = (props) => {
//   return React.createElement("div", {}, [
//     React.createElement("h3", {}, props.Name),
//     React.createElement("h3", {}, props.Age),
//     React.createElement("h3", {}, props.HomeTown),
//   ]);
// };

const Student = ({ name, age, homeTown }) => {
  return (
    <div>
      <h3>{name}</h3>
      <h3>{age}</h3>
      <h3>{homeTown}</h3>
    </div>
  );
};

Student.PropTypes = {
  name: PropTypes.string,
  age: PropTypes.number,
  homeTown: PropTypes.string,
};

export default Student;
