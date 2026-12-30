const allowedTransitions = new Map([
    ['pending', ['confirmed', 'cancelled']],
    ['confirmed', ['shipped', 'cancelled']],
    ['shipped', ['delivered']],
    ['delivered', []],
    ['cancelled', []]
]);

function isValidStatus(status) {
    return allowedTransitions.has(status);
}

function canTransition(currentStatus, nextStatus) {

    if (!isValidStatus(currentStatus) ||
        !isValidStatus(nextStatus)) {
        return false;
    }

    return allowedTransitions
        .get(currentStatus)
        .includes(nextStatus);
}

module.exports = {
    isValidStatus,
    canTransition
};