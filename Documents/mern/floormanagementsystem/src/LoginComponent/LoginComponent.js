// src/pages/Login.js
import { useState, useEffect } from "react";
import { auth } from "../firebase/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";
import ButtonComponent from "../ButtonComponent/ButtonComponent";
import "./LoginComponent.scss";


const LoginComponent = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/home");
    } catch (error) {
      console.error(error.message);
      alert("Login failed. Please check your credentials.");
    }
  };

  useEffect(() => {
    if (user) navigate("/home");
  }, [user, navigate]);

  return (
    <div className="login">
      <div className="login__card">
        <h1 className="login__brand">Floor Management System</h1>
        {/* <p className="login__subtitle">Guest Management System</p> */}

        <form className="login__form" onSubmit={handleLogin}>
          <label className="login__label" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            className="login__input"
            placeholder="Enter your email"
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label className="login__label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="login__input"
            placeholder="Enter your password"
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <ButtonComponent
            as="button"
            type="submit"
            className="login__submit ui-btn"
          >
            Login
          </ButtonComponent>
        </form>
      </div>
    </div>
  );
};

export default LoginComponent;
