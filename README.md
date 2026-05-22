## File Service

## Clone project

```
git clone https://github.com/pyonic/erp-test.git
cd erp-test/
```

> ! Rename .env.example to .env and put you credentials in there

## If you have MySQL running somewhere (or else go to docker section is in the bottom)
SQL - create database
```
CREATE DATABASE erp_aero;
```

Install dependencies

`npm install`

and run migration

`npm run migrate:lasest`

# Commands

- `npm run start`: Production run `node src/server.js`.
- `npm run start:dev`: Watch mode `nodemon src/server.js`.
- `npm run migrate:latest`: Implement latest migrations into DB.

# If you are using docker
```
sudo docker compose up -d
```