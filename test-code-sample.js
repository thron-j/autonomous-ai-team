// Test code with various issues for Super AI Team to find

function processUserData(userData) {
    // Using var instead of const/let
    var apiKey = "hardcoded-api-key-12345";

    // Using == instead of ===
    if (userData == null) {
        return;
    }

    // No error handling
    var response = fetch('https://api.example.com/users', {
        method: 'POST',
        headers: {
            'Authorization': apiKey
        },
        body: JSON.stringify(userData)
    });

    // innerHTML security issue
    document.getElementById('output').innerHTML = userData.name;

    // Memory leak - setTimeout without cleanup
    setTimeout(() => {
        console.log('Processing...');
    }, 5000);

    // Performance issue - nested loops
    for (var i = 0; i < userData.items.length; i++) {
        for (var j = 0; j < userData.items.length; j++) {
            if (userData.items[i].id == userData.items[j].relatedId) {
                console.log('Match found');
            }
        }
    }

    // Logic error - missing return statement
    function calculateTotal(items) {
        let total = 0;
        items.forEach(item => {
            total += item.price;
        });
        // Missing: return total;
    }

    return response;
}

// Architecture issue - no separation of concerns
// Security issue - eval usage
function executeCode(code) {
    return eval(code);
}
