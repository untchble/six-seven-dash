
import { database, auth } from "./firebase.js";

import {
    ref,
    set,
    get,
    onValue,
    update,
    remove,
    runTransaction,
     onDisconnect
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js";

import {
    signInAnonymously,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

// ===== VK BRIDGE INITIALIZATION =====

if (window.vkBridge) {

    window.vkBridge.send("VKWebAppInit")
        .then(function() {
            console.log("VK BRIDGE INITIALIZED!");
        })
        .catch(function(error) {
            console.warn("VK Bridge initialization error:", error);
        });

} else {
    console.warn("VK Bridge is not available!");
}

let onlineRoomDirectoryRef = null;

// ===== SIX SEVEN DASH =====
// ===== GAME AUDIO =====

const backgroundMusic = document.getElementById("background-music");
const buttonSound = document.getElementById("button-sound");

const musicIntro = document.getElementById("music-intro");
const introText = document.getElementById("intro-text");

// ===== VOLUME SETTINGS =====

const musicVolumeSlider = document.getElementById("music-volume");
const soundVolumeSlider = document.getElementById("sound-volume");

const musicVolumeValue = document.getElementById("music-volume-value");
const soundVolumeValue = document.getElementById("sound-volume-value");

// Загружаем сохранённые настройки
const savedMusicVolume = localStorage.getItem("musicVolume");
const savedSoundVolume = localStorage.getItem("soundVolume");

musicVolumeSlider.value = savedMusicVolume !== null ? savedMusicVolume : 25;
soundVolumeSlider.value = savedSoundVolume !== null ? savedSoundVolume : 40;

// Применяем громкость
backgroundMusic.volume = musicVolumeSlider.value / 100;
buttonSound.volume = soundVolumeSlider.value / 100;

// Показываем значения
musicVolumeValue.textContent = musicVolumeSlider.value + "%";
soundVolumeValue.textContent = soundVolumeSlider.value + "%";

// Регулировка музыки
musicVolumeSlider.addEventListener("input", function() {

    backgroundMusic.volume = musicVolumeSlider.value / 100;

    musicVolumeValue.textContent = musicVolumeSlider.value + "%";

    localStorage.setItem("musicVolume", musicVolumeSlider.value);

});

// Регулировка звуков кнопок
soundVolumeSlider.addEventListener("input", function() {

    buttonSound.volume = soundVolumeSlider.value / 100;

    soundVolumeValue.textContent = soundVolumeSlider.value + "%";

    localStorage.setItem("soundVolume", soundVolumeSlider.value);

});

// ===== MUSIC INTRO =====

let musicIntroStarted = false;

function startMusicIntro() {

    if (musicIntroStarted) return;

    backgroundMusic.volume = musicVolumeSlider.value / 100;

    backgroundMusic.play()
        .then(function() {
            musicIntroStarted = true;
            console.log("BACKGROUND MUSIC STARTED!");
        })
        .catch(function(error) {
            console.log("Не удалось запустить музыку:", error);
        });

}

// Повторяем попытку при действиях пользователя,
// пока музыка действительно не запустится.
document.addEventListener("click", startMusicIntro);
document.addEventListener("touchstart", startMusicIntro);

// ===== BUTTON SOUNDS =====

function playButtonSound() {

    const volume = Number(soundVolumeSlider.value) / 100;

    if (volume <= 0) return;

    buttonSound.volume = volume;
    buttonSound.currentTime = 0;

    buttonSound.play().catch(function(error) {
        console.log("Не удалось воспроизвести звук кнопки", error);
    });
}

// Звук при нажатии на любую кнопку
document.addEventListener("click", function(event) {

    if (event.target.closest("button")) {
        playButtonSound();
    }

});

const mainMenu = document.getElementById("main-menu");
const modeMenu = document.getElementById("mode-menu");
// Экран онлайн-режима
const onlineMenu = document.getElementById("online-menu");
// Экран создания комнаты
const createRoomScreen = document.getElementById("create-room-screen");
// Экран подключения к комнате
const joinRoomScreen = document.getElementById("join-room-screen");
// Копирование кода комнаты
const copyCodeButton = document.getElementById("copy-code-button");
const roomCodeElement = document.getElementById("room-code");

// ===== COPY ROOM CODE =====

copyCodeButton.addEventListener("click", async function() {

    const code = roomCodeElement.textContent.trim();

    if (!code) return;

    let copied = false;

    // Способ 1: современный Clipboard API
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(code);
            copied = true;
        }
    } catch (error) {
        console.log("Основной способ копирования недоступен:", error);
    }

    // Способ 2: запасной способ копирования
    if (!copied) {
        const textArea = document.createElement("textarea");

        textArea.value = code;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        textArea.style.left = "-9999px";

        document.body.appendChild(textArea);

        textArea.focus();
        textArea.select();
        textArea.setSelectionRange(0, textArea.value.length);

        try {
            copied = document.execCommand("copy");
        } catch (error) {
            console.error("Запасное копирование не удалось:", error);
        }

        document.body.removeChild(textArea);
    }

    // Показываем результат
    if (copied) {
        copyCodeButton.textContent = "COPIED!";
    } else {
        copyCodeButton.textContent = "COPY FAILED";
    }

    setTimeout(function() {
        copyCodeButton.textContent = "COPY CODE";
    }, 1500);

});
// Экран статистики
const statsScreen = document.getElementById("stats-screen");
// Находим кнопки
const playButton = document.getElementById("play-button");
const backButton = document.getElementById("back-button");
// Кнопки статистики
const statsButton = document.getElementById("stats-button");
const statsBackButton = document.getElementById("stats-back-button");
// Продолжительность перехода
const transitionDuration = 350;

// Универсальная функция переключения экранов
// Универсальная функция переключения экранов
function switchScreen(oldScreen, newScreen) {

    // Скрываем все остальные основные экраны
    document.querySelectorAll("#game > main").forEach(function(screen) {

        if (screen !== newScreen) {
            screen.classList.add("hidden");
            screen.style.opacity = "";
        }

    });

    // Показываем нужный экран
    newScreen.classList.remove("hidden");
    newScreen.style.opacity = "0";

    // Плавно проявляем экран
    requestAnimationFrame(function() {
        newScreen.style.opacity = "1";
    });

}
// ===== START ONLINE GAME =====

function startOnlineGame(currentScreen) {

    gameMode = "online";
      // Скрываем выбор первого хода в онлайн-режиме
document.getElementById("first-selector").style.display = "none";
    // Подготавливаем игровое поле
    resetGame();

    // Переходим на игровой экран
    switchScreen(currentScreen, gameScreen);
    // Начинаем получать обновления игровой доски
listenForOnlineGameState();
// Отправляем событие в Google Analytics
if (typeof gtag === "function") {
    gtag("event", "game_start", {
        game_mode: "online",
        player_role: onlinePlayerRole
    });
}
    console.log("ONLINE GAME STARTED!");
    console.log("ROLE:", onlinePlayerRole);
    console.log("ROOM:", onlineRoomCode);
}
// ===== SAVE ONLINE GAME STATE =====

async function saveOnlineGameState() {

    if (gameMode !== "online" || !onlineRoomCode) {
        return;
    }

    const roomRef = ref(database, "rooms/" + onlineRoomCode);

    await update(roomRef, {
        board: board,
currentPlayer: currentPlayer,
winner: checkWinner(),
gameOver: checkWinner() !== null || board.every(function(cell) {
    return cell !== "";
}),
    });

    console.log("ONLINE GAME STATE SAVED!");
}
// ===== RESTART ONLINE GAME =====

async function resetOnlineGame() {

    if (!onlineGameOver || !onlineRoomCode) {
        return;
    }

    const roomRef = ref(database, "rooms/" + onlineRoomCode);

    try {
        await update(roomRef, {
            board: ["", "", "", "", "", "", "", "", ""],
            currentPlayer: "7",
            winner: null,
            gameOver: false
        });

        console.log("ONLINE GAME RESTARTED!");

    } catch (error) {
        console.error("Ошибка перезапуска игры:", error);
    }
}

 // ===== LEAVE ONLINE ROOM =====

async function leaveOnlineRoom() {

    if (!onlineRoomCode || !onlinePlayerRole) {
        return;
    }

    const roomRef = ref(database, "rooms/" + onlineRoomCode);

    try {

        // Проверяем, существует ли ещё комната
        const roomSnapshot = await get(roomRef);

        if (!roomSnapshot.exists()) {

            // Комната уже удалена создателем
            if (stopOnlineGameListener) {
                stopOnlineGameListener();
                stopOnlineGameListener = null;
            }

            onlineRoomCode = null;
            onlinePlayerRole = null;
            onlineGameOver = false;

            console.log("ROOM ALREADY DELETED!");

            return;
        }

        // Останавливаем автоматическое изменение при отключении
        const connectionRef = ref(
            database,
            "rooms/" + onlineRoomCode + "/" +
            (onlinePlayerRole === "host"
                ? "hostConnected"
                : "guestConnected")
        );

        await onDisconnect(connectionRef).cancel();

       // Если выходит создатель — удаляем комнату
if (onlinePlayerRole === "host") {

    // Сначала удаляем запись из каталога
    const directoryRef = ref(
        database,
        "roomDirectory/" + onlineRoomCode
    );

    await remove(directoryRef);

    // Затем удаляем саму комнату
    await remove(roomRef);

} else {

    // Если выходит второй игрок — сообщаем об этом создателю
    await update(roomRef, {
        guestConnected: false,
        status: "closed"
    });

    // Обновляем статус комнаты в каталоге
    const directoryRef = ref(
        database,
        "roomDirectory/" + onlineRoomCode
    );

    await update(directoryRef, {
        status: "closed"
    });

}

        // Отключаем прослушивание комнаты
        if (stopOnlineGameListener) {
            stopOnlineGameListener();
            stopOnlineGameListener = null;
        }

        onlineRoomCode = null;
        onlinePlayerRole = null;
        onlineGameOver = false;

        console.log("LEFT ONLINE ROOM!");

    } catch (error) {

        console.error("Ошибка выхода из комнаты:", error);
        throw error;

    }
}

// PLAY GAME
playButton.addEventListener("click", function() {
    switchScreen(mainMenu, modeMenu);
});
// ===== LISTEN FOR ONLINE GAME STATE =====

function listenForOnlineGameState() {

    const roomRef = ref(database, "rooms/" + onlineRoomCode);

    // Отключаем предыдущее прослушивание
    if (stopOnlineGameListener) {
        stopOnlineGameListener();
    }

    stopOnlineGameListener = onValue(roomRef, function(snapshot) {

        if (!snapshot.exists()) {

    // Комната удалена — соперник вышел
    cells.forEach(function(cell) {
        cell.disabled = true;
    });

    onlineGameOver = true;
    restartButton.disabled = true;

    const victoryMessage = document.getElementById("victory-message");
    const victoryPlayer = document.getElementById("victory-player");

    victoryPlayer.textContent = "OPPONENT LEFT";
    victoryPlayer.style.color = "#a47aff";

    victoryMessage.querySelector("span:last-child").textContent = "GAME ENDED";
    victoryMessage.classList.remove("hidden");

    turnIndicator.textContent = "CONNECTION LOST";
    turnIndicator.style.color = "#a47aff";

    // Отключаем прослушивание удалённой комнаты
    if (stopOnlineGameListener) {
        stopOnlineGameListener();
        stopOnlineGameListener = null;
    }

    console.log("ROOM DELETED — OPPONENT LEFT!");

    return;
}

        const roomData = snapshot.val();
// Проверяем, не вышел ли соперник
const opponentLeft =
    (onlinePlayerRole === "host" &&
        roomData.guestConnected === false &&
        roomData.status !== "waiting") ||

    (onlinePlayerRole === "guest" &&
        roomData.hostConnected === false);

if (opponentLeft || roomData.status === "closed") {

    cells.forEach(function(cell) {
        cell.disabled = true;
    });

    onlineGameOver = true;
    restartButton.disabled = true;

    const victoryMessage = document.getElementById("victory-message");
    const victoryPlayer = document.getElementById("victory-player");

    victoryPlayer.textContent = "OPPONENT LEFT";
    victoryPlayer.style.color = "#a47aff";

    victoryMessage.querySelector("span:last-child").textContent = "GAME ENDED";
    victoryMessage.classList.remove("hidden");

    turnIndicator.textContent = "CONNECTION LOST";
    turnIndicator.style.color = "#a47aff";

    if (stopOnlineGameListener) {
        stopOnlineGameListener();
        stopOnlineGameListener = null;
    }

    console.log("OPPONENT LEFT THE ROOM!");

    return;
}
        // Получаем доску из Firebase
if (!Array.isArray(roomData.board)) {
    return;
}
// Если предыдущая партия завершилась, а теперь началась новая
if (onlineGameOver && !roomData.gameOver) {
    resetGame();
}
// Обновляем локальную доску
board = roomData.board;

// Отображаем цифры на игровом поле
cells.forEach(function(cell, index) {

    cell.textContent = board[index];

    if (board[index] === "7") {
        cell.style.color = "#ff3d9a";
        cell.style.textShadow = "0 0 20px #ff3d9a";
    }
    else if (board[index] === "6") {
        cell.style.color = "#00d9ff";
        cell.style.textShadow = "0 0 20px #00d9ff";
    }
    else {
        cell.style.color = "";
        cell.style.textShadow = "";
    }

});
// Проверяем завершение онлайн-партии
if (roomData.gameOver) {
    onlineGameOver = true;
restartButton.disabled = false;

    // Больше не принимаем ходы
    cells.forEach(function(cell) {
        cell.disabled = true;
    });

    const victoryMessage = document.getElementById("victory-message");
    const victoryPlayer = document.getElementById("victory-player");

    if (roomData.winner) {

        victoryPlayer.textContent = "PLAYER " + roomData.winner;

        victoryPlayer.style.color =
            roomData.winner === "7" ? "#ff3d9a" : "#00d9ff";

        victoryMessage.querySelector("span:last-child").textContent = "WINS!";

        // Подсвечиваем выигрышные клетки
        checkWinner();

        winningCombination.forEach(function(index) {
            cells[index].classList.add("winner-cell");
        });

        showWinningLine();

    } else {

        victoryPlayer.textContent = "DRAW!";
        victoryPlayer.style.color = "#a47aff";

        victoryMessage.querySelector("span:last-child").textContent = "";

    }

    victoryMessage.classList.remove("hidden");

    turnIndicator.textContent = "GAME OVER";
    turnIndicator.style.color = "#a47aff";

    return;
}
// Обновляем очередь
currentPlayer = roomData.currentPlayer;
onlineGameOver = false;
restartButton.disabled = true;

// Обновляем индикатор хода
turnIndicator.textContent = "PLAYER " + currentPlayer + " TURN";

turnIndicator.style.color =
    currentPlayer === "7" ? "#ff3d9a" : "#00d9ff";

console.log("ONLINE GAME UPDATED!");

    });

}
// ===== SETTINGS NAVIGATION =====

const settingsButton = document.getElementById("settings-button");
const settingsScreen = document.getElementById("settings-screen");
const settingsBackButton = document.getElementById("settings-back-button");
// Открываем настройки
settingsButton.addEventListener("click", function() {
    switchScreen(mainMenu, settingsScreen);
});

// Возвращаемся из настроек
settingsBackButton.addEventListener("click", function() {
    switchScreen(settingsScreen, mainMenu);
});
// Открываем статистику
statsButton.addEventListener("click", function() {
    switchScreen(mainMenu, statsScreen);
});

// Возвращаемся из статистики
statsBackButton.addEventListener("click", function() {
    switchScreen(statsScreen, mainMenu);
});
// BACK
backButton.addEventListener("click", function() {
    switchScreen(modeMenu, mainMenu);
});
// ===== BOT MENU NAVIGATION =====

const botButton = document.getElementById("bot-button");
const botMenu = document.getElementById("bot-menu");
const botBackButton = document.getElementById("bot-back-button");

// Открываем выбор сложности
botButton.addEventListener("click", function() {
    switchScreen(modeMenu, botMenu);
});

// Возвращаемся к выбору режима
botBackButton.addEventListener("click", function() {
    switchScreen(botMenu, modeMenu);
});
// ===== ONLINE MENU NAVIGATION =====

const onlineButton = document.getElementById("online-button");
const onlineBackButton = document.getElementById("online-back-button");
// ===== JOIN ROOM NAVIGATION =====

const joinRoomButton = document.getElementById("join-room-button");
const joinRoomBackButton = document.getElementById("join-room-back-button");

// Открываем экран подключения
joinRoomButton.addEventListener("click", function() {
    switchScreen(onlineMenu, joinRoomScreen);
});

// Возвращаемся в онлайн-меню
joinRoomBackButton.addEventListener("click", function() {
    switchScreen(joinRoomScreen, onlineMenu);
});
// ===== JOIN ROOM BUTTON =====

const joinRoomCodeInput = document.getElementById("join-room-code");
const joinRoomConfirmButton = document.getElementById("join-room-confirm-button");
const joinRoomStatus = document.getElementById("join-room-status");

// Разрешаем вводить только цифры
joinRoomCodeInput.addEventListener("input", function() {
    joinRoomCodeInput.value = joinRoomCodeInput.value
        .replace(/\D/g, "")
        .slice(0, 6);
});

// Подключение к комнате
joinRoomConfirmButton.addEventListener("click", async function() {

    const roomCode = joinRoomCodeInput.value.trim();

    // Проверяем длину кода
    if (!/^\d{6}$/.test(roomCode)) {
        joinRoomStatus.textContent = "ENTER 6-DIGIT CODE!";
        return;
    }

    joinRoomConfirmButton.disabled = true;
    joinRoomConfirmButton.textContent = "JOINING...";
    joinRoomStatus.textContent = "CONNECTING TO ROOM...";

    try {

        await joinOnlineRoom(roomCode);

joinRoomStatus.textContent = "ROOM JOINED!";
console.log("Успешное подключение!");

// Запускаем онлайн-игру
startOnlineGame(joinRoomScreen);

    } catch (error) {

        console.error("Ошибка подключения:", error);

        joinRoomStatus.textContent = "ROOM NOT FOUND OR FULL!";

    } finally {

        joinRoomConfirmButton.disabled = false;
        joinRoomConfirmButton.textContent = "JOIN";

    }

});
// ===== CREATE ROOM NAVIGATION =====

const createRoomButton = document.getElementById("create-room-button");
const cancelRoomButton = document.getElementById("cancel-room-button");


createRoomButton.addEventListener("click", async function() {

    createRoomButton.disabled = true;
    createRoomButton.textContent = "CREATING ROOM...";

    try {
       const roomCode = await createOnlineRoom();

// Проверяем, не отменил ли игрок создание
if (roomCreationCancelled || !roomCode) {
    return;
}

switchScreen(onlineMenu, createRoomScreen);

    } catch (error) {
        console.error("Ошибка создания комнаты:", error);
        alert("Не удалось создать комнату. Попробуй ещё раз.");

    } finally {
        createRoomButton.disabled = false;
        createRoomButton.textContent = "✚ CREATE ROOM";
    }

});

cancelRoomButton.addEventListener("click", async function() {

    roomCreationCancelled = true;

    // Отключаем прослушивание комнаты
    if (stopRoomListener) {
        stopRoomListener();
        stopRoomListener = null;
    }

    switchScreen(createRoomScreen, onlineMenu);
});
// Открываем онлайн-меню
onlineButton.addEventListener("click", function() {
    switchScreen(modeMenu, onlineMenu);
});

// Возвращаемся к выбору режимов
onlineBackButton.addEventListener("click", function() {

    // Если создание комнаты ещё идёт — отменяем его
    roomCreationCancelled = true;

    // Возвращаемся к выбору режимов
    switchScreen(onlineMenu, modeMenu);

});
// ===== LOCAL GAME NAVIGATION =====

// Находим экран игры
const gameScreen = document.getElementById("game-screen");

// Находим кнопку локальной игры
const localButton = document.getElementById("local-button");

// Нажатие LOCAL — 2 PLAYERS
localButton.addEventListener("click", function() {
gameMode = "local";
 // Возвращаем выбор первого хода
    document.getElementById("first-selector").style.display = "";
playerSixLabel.textContent = "PLAYER 6";
    resetGame();
    switchScreen(modeMenu, gameScreen);

});
// ===== EASY BOT =====

const easyButton = document.getElementById("easy-button");

// Запускаем игру против EASY
easyButton.addEventListener("click", function() {

    gameMode = "bot";
    playerSixLabel.textContent = "BOT 6";
    botDifficulty = "easy";
 // Очищаем поле перед началом игры
    resetGame();
    // Открываем игровой экран
    switchScreen(botMenu, gameScreen);

});
// ===== MEDIUM BOT =====

const mediumButton = document.getElementById("medium-button");

mediumButton.addEventListener("click", function() {

    gameMode = "bot";
    playerSixLabel.textContent = "BOT 6";
    botDifficulty = "medium";

    resetGame();

    switchScreen(botMenu, gameScreen);

});
// ===== HARD BOT =====

const hardButton = document.getElementById("hard-button");

hardButton.addEventListener("click", function() {

    gameMode = "bot";
    playerSixLabel.textContent = "BOT 6";
    botDifficulty = "hard";

    resetGame();

    switchScreen(botMenu, gameScreen);

});
// ===== GAME LOGIC =====

// Все клетки игрового поля
const cells = document.querySelectorAll(".cell");
// Игровое поле и линия победы
const gameBoard = document.querySelector(".game-board");
const winningLine = document.getElementById("winning-line");
// Индикатор очереди
const turnIndicator = document.getElementById("turn-indicator");
// Находим табло счёта
const scoreSevenElement = document.getElementById("score-seven");
const scoreSixElement = document.getElementById("score-six");
const playerSixLabel = document.getElementById("player-six-label");
// Текущий игрок
let currentPlayer = "7";
// Режим игры
let gameMode = "local";
// ===== ONLINE MULTIPLAYER =====

let onlineRoomCode = null;
let onlinePlayerRole = null;
// Прослушивание изменений игровой доски
let stopOnlineGameListener = null;
let onlineGameOver = false;
// Сложность бота
let botDifficulty = "easy";
let botMoveTimer = null;
// Счёт игроков
let scoreSeven = 0;
let scoreSix = 0;
// ===== FIRST TURN SETTINGS =====

let firstTurnMode = "auto";
let botStartsNextGame = false;

// ===== FIRST TURN SELECTOR =====

const firstOptions = document.querySelectorAll(".first-option");

firstOptions.forEach(function(option) {

    option.addEventListener("click", function() {

        // Запоминаем выбранный режим
        firstTurnMode = option.dataset.first;

        // Переключаем подсветку
        firstOptions.forEach(function(button) {
            button.classList.remove("active");
        });

        option.classList.add("active");

    });

});

// ===== SAVED STATISTICS =====

// Загружаем статистику из браузера
let totalWinsSeven = Number(localStorage.getItem("totalWinsSeven")) || 0;
let totalWinsSix = Number(localStorage.getItem("totalWinsSix")) || 0;
let totalDraws = Number(localStorage.getItem("totalDraws")) || 0;

// Обновляем цифры на экране статистики
function updateStatisticsDisplay() {

    // Показываем количество побед и ничьих
    document.getElementById("stats-seven-wins").textContent = totalWinsSeven;
    document.getElementById("stats-six-wins").textContent = totalWinsSix;
    document.getElementById("stats-draws").textContent = totalDraws;

    // Общее количество партий
    const totalGames = totalWinsSeven + totalWinsSix + totalDraws;

    document.getElementById("stats-total-games").textContent = totalGames;

    // Рассчитываем проценты
    let sevenRate = 0;
    let sixRate = 0;
    let drawRate = 0;

    if (totalGames > 0) {
        sevenRate = Math.round(totalWinsSeven / totalGames * 100);
        sixRate = Math.round(totalWinsSix / totalGames * 100);
        drawRate = Math.round(totalDraws / totalGames * 100);
    }

    // Показываем проценты
    document.getElementById("stats-seven-rate").textContent =
        sevenRate + "% WIN RATE";

    document.getElementById("stats-six-rate").textContent =
        sixRate + "% WIN RATE";

    document.getElementById("stats-draw-rate").textContent =
        drawRate + "% DRAW RATE";
}
// ===== RESET STATISTICS =====

const resetStatsButton = document.getElementById("reset-stats-button");
const resetConfirm = document.getElementById("reset-confirm");
const confirmResetButton = document.getElementById("confirm-reset");
const cancelResetButton = document.getElementById("cancel-reset");

// Открываем окно подтверждения
resetStatsButton.addEventListener("click", function() {
    resetConfirm.classList.remove("hidden");
});

// NO — закрываем окно
cancelResetButton.addEventListener("click", function() {
    resetConfirm.classList.add("hidden");
});

// YES — сбрасываем статистику
confirmResetButton.addEventListener("click", function() {
    totalWinsSeven = 0;
    totalWinsSix = 0;
    totalDraws = 0;

    localStorage.removeItem("totalWinsSeven");
    localStorage.removeItem("totalWinsSix");
    localStorage.removeItem("totalDraws");

    updateStatisticsDisplay();

    resetConfirm.classList.add("hidden");
});
// Сразу показываем сохранённые результаты
updateStatisticsDisplay();

// Состояние игрового поля
let board = ["", "", "", "", "", "", "", "", ""];


// ===== MOVE SYSTEM =====

function makeMove(index) {

    // Проверяем, свободна ли клетка
    if (board[index] !== "") {
        return;
    }

    // Записываем ход
    board[index] = currentPlayer;

    // Находим элемент клетки
    const cell = cells[index];

    // Показываем цифру
    cell.textContent = currentPlayer;

    // Красим цифру
    if (currentPlayer === "7") {
        cell.style.color = "#ff3d9a";
        cell.style.textShadow = "0 0 20px #ff3d9a";
    } else {
        cell.style.color = "#00d9ff";
        cell.style.textShadow = "0 0 20px #00d9ff";
    }

    // Проверяем победителя
    const winner = checkWinner();

    if (winner !== null) {
// Отправляем событие победы в Google Analytics
if (typeof gtag === "function") {
    gtag("event", "game_win", {
        game_mode: gameMode,
        winner: winner
    });
}
        // Начисляем очко победителю
        if (winner === "7") {
            scoreSeven++;
            scoreSevenElement.textContent = scoreSeven;

            totalWinsSeven++;
            localStorage.setItem("totalWinsSeven", totalWinsSeven);

        } else {
            scoreSix++;
            scoreSixElement.textContent = scoreSix;

            totalWinsSix++;
            localStorage.setItem("totalWinsSix", totalWinsSix);
        }

        // Обновляем статистику
        updateStatisticsDisplay();

        // Подсвечиваем выигрышные клетки
        winningCombination.forEach(function(index) {
            cells[index].classList.add("winner-cell");
        });

        // Показываем выигрышную линию
        showWinningLine();

        const victoryMessage = document.getElementById("victory-message");
        const victoryPlayer = document.getElementById("victory-player");

        if (gameMode === "bot" && winner === "6") {
    victoryPlayer.textContent = "BOT 6";
} else {
    victoryPlayer.textContent = "PLAYER " + winner;
}

        if (winner === "7") {
            victoryPlayer.style.color = "#ff3d9a";
        } else {
            victoryPlayer.style.color = "#00d9ff";
        }

        victoryMessage.classList.remove("hidden");

        turnIndicator.textContent = "PLAYER " + winner + " WINS!";

        if (winner === "7") {
            turnIndicator.style.color = "#ff3d9a";
        } else {
            turnIndicator.style.color = "#00d9ff";
        }

        // Больше не принимаем ходы
        cells.forEach(function(cell) {
            cell.disabled = true;
        });
// Сохраняем победную доску в Firebase
if (gameMode === "online") {
    saveOnlineGameState().catch(function(error) {
        console.error("Ошибка сохранения победы:", error);
    });
}
        return;
    }

    // Проверяем ничью
    if (board.every(function(cell) {
        return cell !== "";
    })) {
// Отправляем событие ничьей в Google Analytics
if (typeof gtag === "function") {
    gtag("event", "game_draw", {
        game_mode: gameMode
    });
}
        const victoryMessage = document.getElementById("victory-message");
        const victoryPlayer = document.getElementById("victory-player");

        victoryPlayer.textContent = "DRAW!";

        totalDraws++;
        localStorage.setItem("totalDraws", totalDraws);

        updateStatisticsDisplay();

        victoryMessage.querySelector("span:last-child").textContent = "";
        victoryPlayer.style.color = "#a47aff";

        victoryMessage.classList.remove("hidden");

        turnIndicator.textContent = "GAME OVER";
        turnIndicator.style.color = "#a47aff";

        // Больше не принимаем ходы
        cells.forEach(function(cell) {
            cell.disabled = true;
        });
// Сохраняем ничью в Firebase
if (gameMode === "online") {
    saveOnlineGameState().catch(function(error) {
        console.error("Ошибка сохранения ничьей:", error);
    });
}
        return;
    }

    // Меняем игрока
    if (currentPlayer === "7") {
        currentPlayer = "6";
    } else {
        currentPlayer = "7";
    }

   // Обновляем индикатор очереди
if (gameMode === "bot" && currentPlayer === "6") {
    turnIndicator.textContent = "BOT 6 TURN";
} else {
    turnIndicator.textContent = "PLAYER " + currentPlayer + " TURN";
}

    // Меняем цвет индикатора
    if (currentPlayer === "7") {
        turnIndicator.style.color = "#ff3d9a";
    } else {
        turnIndicator.style.color = "#00d9ff";
    }
    // Сохраняем ход в Firebase
if (gameMode === "online") {
    saveOnlineGameState().catch(function(error) {
        console.error("Ошибка сохранения хода:", error);
    });
}
   // Если сейчас режим BOT и очередь игрока 6
if (gameMode === "bot" && currentPlayer === "6") {

    setTimeout(function() {
        makeBotMove();
    }, 500);

} 
}


// ===== CELL CLICK HANDLERS =====

cells.forEach(function(cell) {
    cell.addEventListener("click", function() {

        // Не разрешаем игроку ходить вместо бота
        if (gameMode === "bot" && currentPlayer === "6") {
            return;
        }
// Проверяем очередь игрока в ONLINE
if (gameMode === "online") {

    if (onlinePlayerRole === "host" && currentPlayer !== "7") {
        return;
    }

    if (onlinePlayerRole === "guest" && currentPlayer !== "6") {
        return;
    }

}
        const index = Number(cell.dataset.cell);
        makeMove(index);
    });
});

// ===== BOT MOVE =====

function makeBotMove() {

    // EASY — случайный ход
    if (botDifficulty === "easy") {
        makeEasyMove();
    }

    // MEDIUM — стратегический ход
    else if (botDifficulty === "medium") {
        makeMediumMove();
    }
// HARD — продвинутый алгоритм
else if (botDifficulty === "hard") {
    makeHardMove();
}
}

// ===== EASY BOT =====

function makeEasyMove() {

    // Находим свободные клетки
    const emptyCells = [];

    board.forEach(function(cell, index) {
        if (cell === "") {
            emptyCells.push(index);
        }
    });

    // Если свободных клеток нет, выходим
    if (emptyCells.length === 0) {
        return;
    }

    // Выбираем случайную свободную клетку
    const randomIndex = Math.floor(Math.random() * emptyCells.length);
    const move = emptyCells[randomIndex];

    // Делаем ход
    makeMove(move);
}

 // ===== MEDIUM BOT =====

function makeMediumMove() {

    // 1. Ищем возможность победить
    let move = findWinningMove("6");

    // 2. Если победить нельзя — блокируем игрока 7
    if (move === null) {
        move = findWinningMove("7");
    }

    // 3. Если угроз нет — случайный ход
    if (move === null) {
        const emptyCells = [];

        board.forEach(function(cell, index) {
            if (cell === "") {
                emptyCells.push(index);
            }
        });

        const randomIndex = Math.floor(Math.random() * emptyCells.length);
        move = emptyCells[randomIndex];
    }

    // Делаем ход
    makeMove(move);
}


// ===== FIND WINNING MOVE =====

function findWinningMove(player) {

    // Проверяем все клетки
    for (let i = 0; i < board.length; i++) {

        // Пропускаем занятые клетки
        if (board[i] !== "") {
            continue;
        }

        // Временно ставим цифру
        board[i] = player;

        // Проверяем победу
        const winner = checkWinner();

        // Возвращаем клетку в исходное состояние
        board[i] = "";

        // Если ход приводит к победе
        if (winner === player) {
            return i;
        }
    }

    return null;
}
// ===== MINIMAX ALGORITHM =====
    
function evaluateBoard(depth) {

    const winner = checkWinner();

    // Победа бота — чем раньше, тем лучше
    if (winner === "6") {
        return 10 - depth;
    }

    // Победа игрока — чем позже, тем лучше
    if (winner === "7") {
        return depth - 10;
    }

    // Ничья или игра продолжается
    return 0;
}

// ===== MINIMAX =====

function minimax(isMaximizing, depth) {

    // Проверяем результат партии
    const score = evaluateBoard(depth);

    // Если партия закончилась
    if (score !== 0 || board.every(function(cell) {
        return cell !== "";
    })) {
        return score;
    }

    // Ход бота (6)
    if (isMaximizing) {

        let bestScore = -Infinity;

        for (let i = 0; i < board.length; i++) {

            if (board[i] === "") {

                board[i] = "6";

                const score = minimax(false, depth + 1);

                board[i] = "";

                bestScore = Math.max(score, bestScore);
            }
        }

        return bestScore;
    }

    // Ход человека (7)
    else {

        let bestScore = Infinity;

        for (let i = 0; i < board.length; i++) {

            if (board[i] === "") {

                board[i] = "7";

                const score = minimax(true, depth + 1);

                board[i] = "";

                bestScore = Math.min(score, bestScore);
            }
        }

        return bestScore;
    }
}

// ===== HARD BOT =====

function makeHardMove() {

    let bestScore = -Infinity;
    let bestMove = null;

    // Перебираем все свободные клетки
    for (let i = 0; i < board.length; i++) {

        if (board[i] === "") {

            // Временно ставим 6
            board[i] = "6";

            // Просчитываем последствия хода
            const score = minimax(false, 0);

            // Возвращаем клетку
            board[i] = "";

            // Запоминаем лучший ход
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }

    // Делаем лучший ход
    if (bestMove !== null) {
        makeMove(bestMove);
    }
}

// ===== WINNING LINE =====

function showWinningLine() {


    const firstCell = cells[winningCombination[0]];
    const lastCell = cells[winningCombination[2]];

    const firstRect = firstCell.getBoundingClientRect();
    const lastRect = lastCell.getBoundingClientRect();
    const boardRect = gameBoard.getBoundingClientRect();

    // Центры первой и последней клеток
    const x1 = firstRect.left + firstRect.width / 2 - boardRect.left;
    const y1 = firstRect.top + firstRect.height / 2 - boardRect.top;

    const x2 = lastRect.left + lastRect.width / 2 - boardRect.left;
    const y2 = lastRect.top + lastRect.height / 2 - boardRect.top;

    // Длина и угол линии
    const length = Math.hypot(x2 - x1, y2 - y1);
    const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;

    // Позиционируем линию
    winningLine.style.left = x1 + "px";
    winningLine.style.top = y1 + "px";
    winningLine.style.width = length + "px";
    winningLine.style.transform = "rotate(" + angle + "deg) scaleX(0)";

    // Цвет победителя
    if (board[winningCombination[0]] === "7") {
        winningLine.style.background = "#ff3d9a";
        winningLine.style.color = "#ff3d9a";
    } else {
        winningLine.style.background = "#00d9ff";
        winningLine.style.color = "#00d9ff";
    }

    // Запускаем анимацию
    requestAnimationFrame(function() {
        winningLine.classList.add("show");
        winningLine.style.transform = "rotate(" + angle + "deg) scaleX(1)";
    });
}
// ===== WIN CONDITIONS =====
// Запоминаем выигрышные клетки
let winningCombination = null;
// Все возможные выигрышные комбинации
const winningCombinations = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],

    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],

    [0, 4, 8],
    [2, 4, 6]
];

// Проверяем победу
function checkWinner() {

    for (const combination of winningCombinations) {

        const [a, b, c] = combination;

        if (
            board[a] !== "" &&
            board[a] === board[b] &&
            board[a] === board[c]
        ) {
            winningCombination = combination;
            return board[a];
        }

    }

    return null;
}

// ===== ONLINE ROOM CODE =====

function generateRoomCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}
let roomCreationCancelled = false;
// Отслеживание изменений комнаты
let stopRoomListener = null;

// ===== CREATE ONLINE ROOM =====

async function createOnlineRoom() {
    console.time("CREATE ROOM TIME");

    console.time("AUTH TIME");
const user = await waitForAuth();
console.timeEnd("AUTH TIME");
    console.log("HOST UID:", user.uid);

    if (!user) {
        console.error("Игрок ещё не авторизован!");
        return null;
    }

    roomCreationCancelled = false;

    let roomCode = generateRoomCode();

    // Максимум 10 попыток
    for (let attempt = 0; attempt < 10; attempt++) {

        if (roomCreationCancelled) {
            return null;
        }

        const roomRef = ref(database, "rooms/" + roomCode);

        const hostConnectionRef = ref(
            database,
            "rooms/" + roomCode + "/hostConnected"
        );

        // Запускаем регистрацию отключения параллельно с созданием
       console.time("TRANSACTION + DISCONNECT TIME");

const results = await Promise.allSettled([

    runTransaction(roomRef, function(currentData) {

                if (currentData === null) {
                    return {
                        host: user.uid,
                        guest: null,
                        hostConnected: true,
                        guestConnected: false,
                        status: "waiting",
                        board: ["", "", "", "", "", "", "", "", ""],
                        currentPlayer: "7",
                        createdAt: Date.now()
                    };
                }

                return;
            }),

            onDisconnect(hostConnectionRef).set(false)

]);

console.timeEnd("TRANSACTION + DISCONNECT TIME");
        const transactionResult = results[0];
        const disconnectResult = results[1];

        // Проверяем ошибки Firebase
        if (
            transactionResult.status === "rejected" ||
            disconnectResult.status === "rejected"
        ) {

            if (
                transactionResult.status === "fulfilled" &&
                transactionResult.value.committed
            ) {
                await remove(roomRef);
            }

            await onDisconnect(hostConnectionRef).cancel();

            throw new Error("Не удалось создать комнату или настроить отключение.");

        }

        const result = transactionResult.value;

        // Если пользователь отменил создание
        if (roomCreationCancelled) {

            if (result.committed) {
                await remove(roomRef);
            }

            await onDisconnect(hostConnectionRef).cancel();

            return null;
        }

        if (result.committed) {

            onlineRoomCode = roomCode;
            onlinePlayerRole = "host";
            // Добавляем комнату в публичный каталог
onlineRoomDirectoryRef = ref(
    database,
    "roomDirectory/" + roomCode
);
console.time("DIRECTORY WRITE TIME");
await set(onlineRoomDirectoryRef, {
    status: "waiting",
    createdAt: Date.now()
});
console.timeEnd("DIRECTORY WRITE TIME");
            document.getElementById("room-code").textContent = roomCode;
// Отправляем событие создания комнаты в Google Analytics
if (typeof gtag === "function") {
    gtag("event", "room_created", {
        game_mode: "online"
    });
}
            console.log("ROOM CREATED:", roomCode);

listenForRoomChanges(roomCode);

console.timeEnd("CREATE ROOM TIME");

return roomCode;
        }

        // Комната с таким кодом уже существует
        await onDisconnect(hostConnectionRef).cancel();

        roomCode = generateRoomCode();
    }

    throw new Error("Не удалось подобрать свободный код комнаты.");
}


// ===== JOIN ONLINE ROOM =====

async function joinOnlineRoom(roomCode) {
    console.time("JOIN ROOM TIME");

    const user = await waitForAuth();

    if (!user) {
        throw new Error("Игрок ещё не авторизован!");
    }

    console.log("GUEST UID:", user.uid);

    // Проверяем наличие комнаты в каталоге
    const directoryRef = ref(
        database,
        "roomDirectory/" + roomCode
    );

    const directorySnapshot = await get(directoryRef);

    if (!directorySnapshot.exists()) {
        throw new Error("Комната не найдена!");
    }

    const directoryData = directorySnapshot.val();

    if (directoryData.status !== "waiting") {
        throw new Error("Комната уже занята!");
    }

    // Получаем ссылку только на поле guest
    const guestRef = ref(
        database,
        "rooms/" + roomCode + "/guest"
    );

    // Пытаемся занять свободное место
    const result = await runTransaction(
        guestRef,
        function(currentGuest) {

            // Если место уже занято — отменяем подключение
            if (currentGuest !== null) {
                return;
            }

            // Записываем UID второго игрока
            return user.uid;
        }
    );

    if (!result.committed) {
        throw new Error("Комната уже занята или подключение отменено.");
    }

    // Регистрируем отключение гостя
    const guestConnectionRef = ref(
        database,
        "rooms/" + roomCode + "/guestConnected"
    );

    await onDisconnect(guestConnectionRef).set(false);

    // Переводим комнату в режим игры
    const roomRef = ref(
        database,
        "rooms/" + roomCode
    );

    await update(roomRef, {
        guestConnected: true,
        status: "playing"
    });
// Отправляем событие успешного подключения
if (typeof gtag === "function") {
    gtag("event", "room_joined", {
        game_mode: "online",
        player_role: "guest"
    });
}
    console.log("JOINED ROOM:", roomCode);

    onlineRoomCode = roomCode;
    onlinePlayerRole = "guest";

    console.timeEnd("JOIN ROOM TIME");

    return true;
}


function listenForRoomChanges(roomCode) {

    const roomRef = ref(database, "rooms/" + roomCode);

    // Отключаем предыдущее прослушивание
    if (stopRoomListener) {
        stopRoomListener();
        stopRoomListener = null;
    }

    stopRoomListener = onValue(roomRef, function(snapshot) {

        if (!snapshot.exists()) {
            return;
        }

        const roomData = snapshot.val();

        // Проверяем подключение второго игрока
        if (roomData.guest) {

            const roomStatus = document.getElementById("room-status");

            roomStatus.textContent = "PLAYER CONNECTED!";
            console.log("SECOND PLAYER CONNECTED!");

            // Отключаем прослушивание комнаты
            if (stopRoomListener) {
                stopRoomListener();
                stopRoomListener = null;
            }

            // Запускаем онлайн-игру
            startOnlineGame(createRoomScreen);
        }

    });

}


// ===== RESET GAME FUNCTION =====

function resetGame() {

    // Отменяем предыдущий запланированный ход бота
    clearTimeout(botMoveTimer);
    botMoveTimer = null;

    // Очищаем игровое поле
    board = ["", "", "", "", "", "", "", "", ""];

    cells.forEach(function(cell) {
        cell.textContent = "";
        cell.disabled = false;
        cell.classList.remove("winner-cell");
        cell.style.color = "";
        cell.style.textShadow = "";
    });

    // Убираем выигрышную линию
    winningLine.classList.remove("show");
    winningLine.style.transform = "scaleX(0)";

    // Сбрасываем победную комбинацию
    winningCombination = null;

    // Определяем, кто начинает новую партию
    if (firstTurnMode === "7") {
        currentPlayer = "7";
    }
    else if (firstTurnMode === "6") {
        currentPlayer = "6";
    }
    else {
        currentPlayer = botStartsNextGame ? "6" : "7";
    }

    // Если начинает бот — запускаем его ход
    if (gameMode === "bot" && currentPlayer === "6") {
        botMoveTimer = setTimeout(function() {
            botMoveTimer = null;
            makeBotMove();
        }, 500);
    }

    // Меняем очередность только в режиме AUTO
    if (firstTurnMode === "auto") {
        botStartsNextGame = !botStartsNextGame;
    }

    if (gameMode === "bot" && currentPlayer === "6") {
        turnIndicator.textContent = "BOT 6 TURN";
    } else {
        turnIndicator.textContent = "PLAYER " + currentPlayer + " TURN";
    }

    if (currentPlayer === "7") {
        turnIndicator.style.color = "#ff3d9a";
    } else {
        turnIndicator.style.color = "#00d9ff";
    }

    // Скрываем сообщение о результате
    const victoryMessage = document.getElementById("victory-message");
    const victoryPlayer = document.getElementById("victory-player");

    victoryPlayer.textContent = "PLAYER 7";
    victoryPlayer.style.color = "#ff3d9a";

    victoryMessage.querySelector("span:last-child").textContent = "WINS!";
    victoryMessage.classList.add("hidden");

    // Блокируем RESTART только в онлайн-режиме
    restartButton.disabled = gameMode === "online";
}


// ===== RESTART BUTTON =====

const restartButton = document.getElementById("restart-button");

restartButton.disabled = true;

restartButton.addEventListener("click", function() {

    if (gameMode === "online") {
        resetOnlineGame();
        return;
    }

    resetGame();
});


// ===== MAIN MENU BUTTON =====

const mainMenuButton = document.getElementById("main-menu-button");

mainMenuButton.addEventListener("click", async function() {

    try {

        // Если играем онлайн — пытаемся покинуть комнату
if (gameMode === "online") {
    try {
        await leaveOnlineRoom();
    } catch (error) {
        console.error("Ошибка выхода из онлайн-комнаты:", error);
    }
} else {
    // В LOCAL и BOT сбрасываем партию
    restartButton.click();
}

// Возвращаемся в главное меню в любом случае
switchScreen(gameScreen, mainMenu);

    } catch (error) {
        console.error("Ошибка выхода из игры:", error);
    }

});



// ===== FIREBASE AUTHENTICATION =====

let authReady = null;

authReady = new Promise(function(resolve, reject) {

    const unsubscribe = onAuthStateChanged(auth, function(user) {

        if (user) {
            console.log("SIX SEVEN DASH: игрок авторизован!");
            console.log("PLAYER ID:", user.uid);

            unsubscribe();
            resolve(user);

        } else {
            signInAnonymously(auth).catch(function(error) {
                console.error("Ошибка авторизации:", error);
                reject(error);
            });
        }

    }, function(error) {
        console.error("Ошибка проверки авторизации:", error);
        reject(error);
    });

});

async function waitForAuth() {
    if (auth.currentUser) {
        return auth.currentUser;
    }

    return await authReady;
}

