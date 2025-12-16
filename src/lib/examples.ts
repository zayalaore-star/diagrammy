export const examples = [
  {
    name: "User Login Flow",
    code: `participant User as "🙋‍♀️"
participant App as "📱"
participant Server as "💻"
note right of User: User wants to log in

User -> App: Enters credentials
activate App
App -> Server: POST /login
activate Server
Server --> App: Auth Token
deactivate Server
App --> User: Logged in successfully!
deactivate App`,
  },
  {
    name: "API Data Fetch",
    code: `participant Client as "🖥️"
participant API as "☁️"
participant Database as "🗃️"

Client -> API: GET /users/123
activate API
API -> Database: SELECT * FROM users WHERE id=123
activate Database
note over Database: Fetching data...
Database --> API: User data
deactivate Database
API --> Client: { id: 123, name: "Cutie" }
deactivate API`,
  },
  {
    name: "Boba Date",
    code: `participant Bun as "🐰"
participant Bear as "🐻"

note right of Bun: Bun is thirsty!
Bun -> Bear: Want to get boba?
activate Bear
Bear -> Bear: Thinks about it...
deactivate Bear
Bear --> Bun: Yes! Let's go!`,
  },
];
