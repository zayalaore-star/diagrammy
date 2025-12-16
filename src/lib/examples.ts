export const examples = [
  {
    name: "User Login Flow",
    code: `participant User as "🙋‍♀️"
participant App as "📱"
participant Server as "💻"

User -> App: Enters credentials
App -> Server: POST /login
Server --> App: Auth Token
App --> User: Logged in successfully!`,
  },
  {
    name: "API Data Fetch",
    code: `participant Client as "🖥️"
participant API as "☁️"
participant Database as "🗃️"

Client -> API: GET /users/123
API -> Database: SELECT * FROM users WHERE id=123
Database --> API: User data
API --> Client: { id: 123, name: "Cutie" }`,
  },
  {
    name: "Cute Animal Conversation",
    code: `participant Cat as "🐱"
participant Dog as "🐶"

Cat -> Dog: Meow?
Dog --> Cat: Woof!
Cat -> Dog: Purrrr...
Dog --> Cat: *wags tail*`,
  },
];
