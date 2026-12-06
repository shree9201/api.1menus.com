<?php
$pageName = basename(__FILE__, '.php');
APIInfoPageStart($pageName, "Retrieves active nearby attractions, their active categories, and available images.");
?>
        <tbody>
            <tr><td>Endpoint</td><td><code><?php echo $pageName;?></code></td></tr>
            <tr><td>Method</td><td><strong>GET or POST</strong></td></tr>
            <tr><td>Request fields</td><td>
                <code>userId</code> (required), <code>categoryId</code> (optional positive integer).
                Attractions are limited to the requested user.
            </td></tr>
            <tr><td>Response</td><td><details><summary><strong>Response</strong></summary>
<pre>
[
    {
        "id": 1,
        "title": "Darshan Museum",
        "category_id": 1,
        "category": { "id": 1, "title": "Tourist Attractions" },
        "primary_image": "https://example.com/image.jpg",
        "images": [
            {
                "id": 1,
                "attraction_id": 1,
                "image_url": "https://example.com/image.jpg",
                "image_title": "Darshan Museum - Main View",
                "is_primary": "1",
                "sq": "1"
            }
        ]
    }
]
</pre>
            <p>Returns an array of active attractions. Each attraction contains its category and an <code>images</code> array; if no attractions match, the response is an empty array.</p>
        </details></td></tr>
        </tbody>
<?php APIInfoPageEnd(); ?>
